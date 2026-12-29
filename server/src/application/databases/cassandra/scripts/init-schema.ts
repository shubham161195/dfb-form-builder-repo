/**
 * Create the SQLite document tables that replace the former Cassandra schema.
 */
import path from 'node:path';

import Database from 'better-sqlite3';

import { SQLITE_DOCUMENT_SCHEMA } from '@application/databases/sqlite/document-schema';

const resolveSqlitePath = (): string => {
  if (process.env.SQLITE_PATH?.trim()) {
    return path.resolve(process.env.SQLITE_PATH.trim());
  }
  return path.resolve(process.cwd(), 'data', 'becafe.sqlite');
};

async function main(): Promise<void> {
  const sqlitePath = resolveSqlitePath();
  const db = new Database(sqlitePath);
  db.pragma('journal_mode = WAL');
  db.exec(SQLITE_DOCUMENT_SCHEMA);
  db.close();
  // eslint-disable-next-line no-console
  console.log(`SQLite document schema applied at ${sqlitePath}`);
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('SQLite document schema initialization failed:', error);
  process.exitCode = 1;
});
