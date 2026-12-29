const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const serverRoot = path.resolve(__dirname, '..');
const schemaPath = path.join(
  serverRoot,
  'src/application/databases/prisma/schema.prisma'
);
const outDir = path.join(
  serverRoot,
  'src/application/databases/prisma/migrations/20261229163000_sqlite_ensure_prisma_schema'
);
const outFile = path.join(outDir, 'migration.sql');
const idempotentScript = path.join(
  serverRoot,
  'src/application/databases/prisma/scripts/make-sqlite-idempotent-migration.mjs'
);

const diff = spawnSync(
  'npx',
  [
    'prisma',
    'migrate',
    'diff',
    '--from-empty',
    '--to-schema-datamodel',
    schemaPath,
    '--script',
  ],
  { cwd: serverRoot, encoding: 'utf8', shell: true }
);

if (diff.status !== 0) {
  console.error(diff.stderr || diff.stdout);
  process.exit(diff.status ?? 1);
}

const idempotent = spawnSync('node', [idempotentScript], {
  input: diff.stdout,
  encoding: 'utf8',
});

if (idempotent.status !== 0) {
  console.error(idempotent.stderr);
  process.exit(idempotent.status ?? 1);
}

const header = `-- SQLite baseline: ensures every table in the current Prisma schema exists.
-- Older migrations in this folder were authored for PostgreSQL.
-- Fresh SQLite databases: run \`npm run prisma:migrate:deploy\` (uses db push + this file for history).

`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, header + idempotent.stdout, 'utf8');
console.log(`Wrote ${outFile} (${fs.statSync(outFile).size} bytes)`);