/**
 * Converts `prisma migrate diff --script` output into idempotent SQLite DDL.
 * Usage: npx prisma migrate diff ... --script | node make-sqlite-idempotent-migration.mjs
 */
import { readFileSync } from 'node:fs';

let sql = '';
try {
  sql = readFileSync(0, 'utf8');
} catch {
  sql = '';
}

const idempotent = sql
  .replace(/CREATE TABLE "/g, 'CREATE TABLE IF NOT EXISTS "')
  .replace(/CREATE UNIQUE INDEX "/g, 'CREATE UNIQUE INDEX IF NOT EXISTS "')
  .replace(/CREATE INDEX "/g, 'CREATE INDEX IF NOT EXISTS "');

process.stdout.write(idempotent);