import path from 'node:path';

import Database from 'better-sqlite3';

type ScriptRow = Record<string, unknown>;

const resolveSqlitePath = (): string => {
  if (process.env.SQLITE_PATH?.trim()) {
    return path.resolve(process.env.SQLITE_PATH.trim());
  }
  return path.resolve(process.cwd(), 'data', 'becafe.sqlite');
};

const bindValue = (value: unknown): unknown => {
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
};

/**
 * Minimal SQLite client used by form export/seed scripts after Cassandra was removed.
 */
export class SqliteScriptClient {
  private db: Database.Database | null = null;

  async connect(): Promise<void> {
    this.db = new Database(resolveSqlitePath());
    this.db.pragma('journal_mode = WAL');
  }

  async shutdown(): Promise<void> {
    this.db?.close();
    this.db = null;
  }

  async execute(
    query: string,
    params: unknown[] = [],
    _options?: unknown
  ): Promise<{ rows: ScriptRow[]; first: () => ScriptRow | null }> {
    if (!this.db) {
      throw new Error('SQLite script client is not connected');
    }

    let sql = query.replace(/\s+/g, ' ').trim().replace(/;$/, '');
    sql = sql.replace(/\b[a-z0-9_]+\.(dynamic_[a-z0-9_]+)/gi, '$1');

    if (/^TRUNCATE\b/i.test(sql)) {
      const table = sql.replace(/^TRUNCATE\s+(TABLE\s+)?/i, '').trim();
      this.db.prepare(`DELETE FROM ${table}`).run();
      return { rows: [], first: () => null };
    }

    const ifNotExists = /\bIF NOT EXISTS\b/i.test(sql);
    sql = sql.replace(/\s+IF NOT EXISTS\b/i, '');
    const bound = params.map(bindValue);

    if (/^\s*INSERT\b/i.test(sql)) {
      if (ifNotExists) {
        sql = sql.replace(/^\s*INSERT\s+INTO/i, 'INSERT OR IGNORE INTO');
      } else {
        sql = sql.replace(/^\s*INSERT\s+INTO/i, 'INSERT OR REPLACE INTO');
      }
      const result = this.db.prepare(sql).run(...bound);
      const row = { '[applied]': result.changes > 0 };
      return { rows: [row], first: () => row };
    }

    if (/^\s*SELECT\b/i.test(sql)) {
      const rows = this.db.prepare(sql).all(...bound) as ScriptRow[];
      return { rows, first: () => rows[0] ?? null };
    }

    this.db.prepare(sql).run(...bound);
    return { rows: [], first: () => null };
  }
}
