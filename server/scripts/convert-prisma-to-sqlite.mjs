import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const prismaDir = join(root, 'src', 'application', 'databases', 'prisma');
const enumsDir = join(prismaDir, 'enums');
const modelsDir = join(prismaDir, 'models');
const srcDir = join(root, 'src');

const enumFiles = readdirSync(enumsDir).filter((file) => file.endsWith('.prisma'));
const enumNames = [];
const enumMembers = {};

for (const file of enumFiles) {
  const content = readFileSync(join(enumsDir, file), 'utf8');
  const nameMatch = content.match(/enum\s+(\w+)\s*\{/);
  if (!nameMatch) continue;
  const enumName = nameMatch[1];
  enumNames.push(enumName);
  const members = [];
  for (const line of content.split(/\r?\n/)) {
    const member = line.match(/^\s*([A-Z][A-Z0-9_]*)\b/);
    if (member) members.push(member[1]);
  }
  enumMembers[enumName] = members;
}

enumNames.sort();

const enumNameSet = new Set(enumNames);

function convertPrismaSource(content) {
  let next = content.replace(/\r\n/g, '\n');
  next = next.replace(/provider\s*=\s*"postgresql"/g, 'provider = "sqlite"');
  next = next.replace(/\s+@db\.[A-Za-z]+(\([^)]*\))?/g, '');

  for (const enumName of enumNames) {
    const members = enumMembers[enumName] ?? [];
    const defaultMember = members[0] ?? 'ACTIVE';
    const fieldPattern = new RegExp(
      `(\\b\\w+\\s+)${enumName}(\\??)(\\s+)@default\\(([A-Z0-9_]+)\\)`,
      'g'
    );
    next = next.replace(fieldPattern, `$1String$2$3@default("$4")`);
    const barePattern = new RegExp(`(\\b\\w+\\s+)${enumName}(\\??)\\b`, 'g');
    next = next.replace(barePattern, `$1String$2`);
    next = next.replaceAll(`@default(${defaultMember})`, `@default("${defaultMember}")`);
  }

  return next;
}

writeFileSync(join(prismaDir, 'schema.base.prisma'), convertPrismaSource(readFileSync(join(prismaDir, 'schema.base.prisma'), 'utf8')));

for (const file of readdirSync(modelsDir).filter((name) => name.endsWith('.prisma'))) {
  const filePath = join(modelsDir, file);
  writeFileSync(filePath, convertPrismaSource(readFileSync(filePath, 'utf8')));
}

const sqliteEnums = `${enumNames
  .map((enumName) => {
    const members = enumMembers[enumName] ?? [];
    const body = members.map((member) => `  ${member}: '${member}',`).join('\n');
    return `export const ${enumName} = {\n${body}\n} as const;\nexport type ${enumName} = (typeof ${enumName})[keyof typeof ${enumName}];`;
  })
  .join('\n\n')}\n`;

writeFileSync(join(prismaDir, 'sqlite-enums.ts'), sqliteEnums);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      walk(full, files);
    } else if (entry.name.endsWith('.ts')) {
      files.push(full);
    }
  }
  return files;
}

function splitSpecifiers(spec) {
  return spec
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const isType = part.startsWith('type ');
      const cleaned = isType ? part.slice(5).trim() : part;
      const [imported, alias] = cleaned.split(/\s+as\s+/);
      return { isType, imported: imported.trim(), alias: alias?.trim() };
    });
}

function formatSpecifiers(items) {
  return items
    .map((item) => {
      const base = item.alias ? `${item.imported} as ${item.alias}` : item.imported;
      return item.isType ? `type ${base}` : base;
    })
    .join(', ');
}

for (const file of walk(srcDir)) {
  const original = readFileSync(file, 'utf8');
  if (!original.includes("@prisma/client")) continue;

  const updated = original.replace(
    /import\s+(type\s+)?\{([^}]+)\}\s+from\s+'@prisma\/client';?/g,
    (full, typeKeyword, spec) => {
      const items = splitSpecifiers(spec);
      const prismaItems = [];
      const enumItems = [];
      for (const item of items) {
        if (enumNameSet.has(item.imported)) enumItems.push(item);
        else prismaItems.push(item);
      }
      if (enumItems.length === 0) return full;

      const lines = [];
      if (prismaItems.length > 0) {
        const prefix = typeKeyword ? 'import type' : 'import';
        const allTypes = prismaItems.every((item) => item.isType || typeKeyword);
        lines.push(
          `${allTypes && !typeKeyword ? 'import type' : prefix} { ${formatSpecifiers(
            prismaItems.map((item) => ({ ...item, isType: typeKeyword ? false : item.isType }))
          )} } from '@prisma/client';`
        );
      }
      const enumPrefix = typeKeyword || enumItems.every((item) => item.isType) ? 'import type' : 'import';
      lines.push(
        `${enumPrefix} { ${formatSpecifiers(
          enumItems.map((item) => ({ ...item, isType: false }))
        )} } from '@application/databases/prisma/sqlite-enums';`
      );
      return lines.join('\n');
    }
  );

  if (updated !== original) writeFileSync(file, updated);
}

mkdirSync(join(root, 'data'), { recursive: true });
console.log(`Converted Prisma schema to SQLite and rewrote ${enumNames.length} enums.`);
