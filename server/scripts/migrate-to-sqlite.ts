/**
 * Copy live PostgreSQL relational data into SQLite.
 * Document tables already live in the same SQLite file.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';

import { SQLITE_DOCUMENT_SCHEMA } from '../src/application/databases/sqlite/document-schema';

const sqlitePath = path.resolve(process.cwd(), 'data', 'becafe.sqlite');

const POSTGRES_CONTAINER = process.env.SOURCE_POSTGRES_CONTAINER || 'node-mvc-postgres';

type PgColumn = {
  column_name: string;
  data_type: string;
  udt_name: string;
};

function psql(sql: string): string {
  return execFileSync(
    'docker',
    ['exec', POSTGRES_CONTAINER, 'psql', '-U', 'postgres', '-d', 'node_app', '-t', '-A', '-c', sql],
    { encoding: 'utf8', maxBuffer: 1024 * 1024 * 200 }
  ).trim();
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function toSqliteValue(value: unknown, column: PgColumn): unknown {
  if (value == null) return null;
  if (column.data_type === 'boolean') return value === true || value === 't' || value === 'true' ? 1 : 0;
  if (column.data_type === 'USER-DEFINED' && typeof value === 'string') return value.toUpperCase();
  if (column.data_type === 'json' || column.data_type === 'jsonb') {
    return typeof value === 'string' ? value : JSON.stringify(value);
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return value;
}

async function migratePostgres(db: Database.Database): Promise<void> {
  const tables = psql(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' ORDER BY tablename;"
  )
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  db.exec('PRAGMA foreign_keys = OFF');

  for (const table of tables) {
    const columnsJson = psql(
      `SELECT COALESCE(json_agg(json_build_object('column_name', column_name, 'data_type', data_type, 'udt_name', udt_name) ORDER BY ordinal_position), '[]'::json) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${table}';`
    );
    const columns = JSON.parse(columnsJson || '[]') as PgColumn[];
    if (columns.length === 0) continue;

    const rowsJson = psql(`SELECT COALESCE(json_agg(t), '[]'::json) FROM ${quoteIdent(table)} t;`);
    const rows = JSON.parse(rowsJson || '[]') as Array<Record<string, unknown>>;

    const existing = db
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?`)
      .get(table) as { name: string } | undefined;

    if (!existing) {
      const columnSql = columns
        .map((column) => `${quoteIdent(column.column_name)}`)
        .join(', ');
      db.exec(`CREATE TABLE IF NOT EXISTS ${quoteIdent(table)} (${columnSql})`);
    }

    db.prepare(`DELETE FROM ${quoteIdent(table)}`).run();
    if (rows.length === 0) {
      console.log(`Postgres ${table}: 0 rows`);
      continue;
    }

    const columnNames = columns.map((column) => column.column_name);
    const placeholders = columnNames.map(() => '?').join(', ');
    const insert = db.prepare(
      `INSERT INTO ${quoteIdent(table)} (${columnNames.map(quoteIdent).join(', ')}) VALUES (${placeholders})`
    );

    const insertMany = db.transaction((records: Array<Record<string, unknown>>) => {
      for (const record of records) {
        insert.run(...columns.map((column) => toSqliteValue(record[column.column_name], column)));
      }
    });
    insertMany(rows);
    console.log(`Postgres ${table}: ${rows.length} rows`);
  }
}

async function main(): Promise<void> {
  mkdirSync(path.dirname(sqlitePath), { recursive: true });
  const db = new Database(sqlitePath);
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');
  db.exec(SQLITE_DOCUMENT_SCHEMA);

  try {
    await migratePostgres(db);
    const users = db.prepare('SELECT COUNT(*) AS count FROM user_master').get() as { count: number };
    const forms = db.prepare('SELECT COUNT(*) AS count FROM dynamic_form_by_id').get() as { count: number };
    const approvals = db.prepare('SELECT COUNT(*) AS count FROM approval_request_by_id').get() as { count: number };
    console.log(
      `SQLite ready at ${sqlitePath} (users=${users.count}, forms=${forms.count}, approvals=${approvals.count})`
    );
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
