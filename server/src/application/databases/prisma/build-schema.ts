import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const prismaDir = join(process.cwd(), 'src', 'application', 'databases', 'prisma');
const basePath = join(prismaDir, 'schema.base.prisma');
const outputPath = join(prismaDir, 'schema.prisma');
const enumsDir = join(prismaDir, 'enums');
const modelsDir = join(prismaDir, 'models');

const base = readFileSync(basePath, 'utf8');
const normalizedBase = base.replace(/\r\n/g, '\n');
const enumFiles = readdirSync(enumsDir)
  .filter((file) => file.endsWith('.prisma'))
  .sort();
const modelFiles = readdirSync(modelsDir)
  .filter((file) => file.endsWith('.prisma'))
  .sort();
const enumsOutputPath = join(prismaDir, 'schema.enums.prisma');
const importPattern = /^\s*import\s+/m;

const readPrismaFile = (path: string) => {
  const content = readFileSync(path, 'utf8');
  if (importPattern.test(content)) {
    throw new Error(
      `Invalid import reference found in Prisma fragment: ${path}. Prisma schema fragments must not use import syntax. Use direct enum/model definitions and let build-schema.ts merge them.`
    );
  }
  return content;
};

const enumsContent = '';

writeFileSync(
  enumsOutputPath,
  `// This file is generated from src/application/databases/prisma/enums/*.prisma\n` +
    `// Do not edit directly. Run npm run prisma:schema:build to regenerate.\n\n${enumsContent}\n`,
  'utf8'
);

const modelsContent = modelFiles
  .map((file) => readPrismaFile(join(modelsDir, file)).trim())
  .join('\n\n');

const marker =
  '// ============================================================================\n// MODELS\n// ============================================================================';
const parts = normalizedBase.split(marker);

if (parts.length !== 2) {
  throw new Error(`Expected marker '${marker}' not found in ${basePath}`);
}

const output = `${parts[0]}// ============================================================================\n// ENUMS\n// ============================================================================\n\n${enumsContent}\n\n${marker}\n\n${modelsContent}\n`;

writeFileSync(outputPath, output, 'utf8');
console.log(`Built ${outputPath} from ${basePath} and ${enumFiles.length} enums.`);
