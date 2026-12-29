// ***** Start Form Builder Testing *****
function toSnakeCase(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
}

function filterModuleMigrationSql(diff, moduleName) {
  const moduleSlug = toSnakeCase(moduleName);
  if (!moduleSlug) throw new Error('A module name is required to scope its migration.');

  const tableName = `${moduleSlug}s`;
  const enumName = `${moduleSlug}_status_enum`;
  const sections = diff.split(/(?=^-- )/m);
  const selectedSections = [];
  let hasModuleTable = false;

  for (const section of sections) {
    const kind = section.match(/^-- ([A-Za-z]+)/)?.[1];
    if (!['CreateEnum', 'CreateTable', 'CreateIndex', 'AddForeignKey'].includes(kind)) continue;

    if (kind === 'CreateEnum') {
      if (section.includes(`CREATE TYPE "${enumName}"`)) selectedSections.push(section.trim());
      continue;
    }

    if (kind === 'CreateTable') {
      if (section.includes(`CREATE TABLE "${tableName}"`)) {
        selectedSections.push(section.trim());
        hasModuleTable = true;
      }
      continue;
    }

    const statements = section
      .replace(/^--[^\r\n]*(?:\r?\n)?/, '')
      .split(';')
      .map((statement) => statement.trim())
      .filter((statement) => statement.includes(`"${tableName}"`));

    if (statements.length > 0) {
      selectedSections.push(`-- ${kind}\n${statements.map((statement) => `${statement};`).join('\n')}`);
    }
  }

  if (!hasModuleTable) {
    throw new Error(`The schema diff did not contain a new "${tableName}" table.`);
  }

  return `${makeModuleSqlIdempotent(selectedSections.join('\n\n'))}\n`;
}

function makeModuleSqlIdempotent(sql) {
  const withTables = sql
    .replace(/CREATE TABLE (?!IF NOT EXISTS)/g, 'CREATE TABLE IF NOT EXISTS ')
    .replace(/CREATE UNIQUE INDEX (?!IF NOT EXISTS)/g, 'CREATE UNIQUE INDEX IF NOT EXISTS ')
    .replace(/CREATE INDEX (?!IF NOT EXISTS)/g, 'CREATE INDEX IF NOT EXISTS ');

  const withEnums = withTables.replace(
    /CREATE TYPE ("[^"]+") AS ENUM (\([^;]+\));/g,
    'DO $$$$ BEGIN\n  CREATE TYPE $1 AS ENUM $2;\nEXCEPTION WHEN duplicate_object THEN NULL;\nEND $$$$;'
  );

  return withEnums.replace(/ALTER TABLE [^;]+;/g, (statement) => {
    return `DO $$ BEGIN\n  ${statement}\nEXCEPTION WHEN duplicate_object THEN NULL;\nEND $$;`;
  });
}

module.exports = { filterModuleMigrationSql, toSnakeCase };
// **** End Form Builder Testing ****
