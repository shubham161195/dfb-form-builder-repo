import path from 'node:path';

import Database from 'better-sqlite3';

import { logger } from '@config/logger';
import { SQLITE_DOCUMENT_SCHEMA } from '@application/databases/sqlite/document-schema';

type ExecuteParams = ReadonlyArray<unknown> | { [key: string]: unknown };

interface ExecuteOptions {
  prepare?: boolean;
  fetchSize?: number;
  pageState?: string;
  [key: string]: unknown;
}

type SqliteRow = Record<string, unknown>;

interface SqliteResultSet {
  rows: SqliteRow[];
  rowLength: number;
  first: () => SqliteRow | null;
}

const TIMESTAMP_COLUMNS = new Set([
  'applied_at',
  'cancelled_at',
  'created_at',
  'updated_at',
  'due_at',
  'acted_at',
  'published_at',
  'submitted_at',
]);

const BOOLEAN_COLUMNS = new Set([
  'requires_approval',
  'auto_approve_if_maker_has_permission',
  'is_active',
  'active',
]);

const JSON_COLUMNS = new Set(['changes', 'steps']);

const DEFAULT_ORDER: Record<string, string> = {
  approval_request_by_entity: 'created_at DESC, id DESC',
  approval_request_by_type: 'created_at DESC, id DESC',
  approval_request_feed: 'created_at DESC, id DESC',
  approval_audit_log_by_request: 'event_id ASC',
  activity_log_by_day: 'event_id DESC',
  dynamic_form_version_by_form: 'version DESC',
  dynamic_submission_by_form: 'submitted_at DESC, id DESC',
  dynamic_audit_log_by_entity: 'event_id DESC',
};

const resolveSqlitePath = (): string => {
  if (process.env.SQLITE_PATH?.trim()) {
    return path.resolve(process.env.SQLITE_PATH.trim());
  }

  const databaseUrl = process.env.DATABASE_URL?.trim() ?? '';
  if (databaseUrl.startsWith('file:')) {
    const filePath = databaseUrl.slice('file:'.length);
    if (path.isAbsolute(filePath)) {
      return filePath;
    }
    return path.resolve(process.cwd(), 'src/application/databases/prisma', filePath);
  }

  return path.resolve(process.cwd(), 'data', 'becafe.sqlite');
};

const serializeValue = (value: unknown): unknown => {
  if (value == null) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (typeof value === 'bigint') {
    return Number(value);
  }
  if (Array.isArray(value)) {
    return value.map(serializeValue);
  }
  if (typeof value === 'object' && value !== null) {
    if (typeof (value as { toString?: unknown }).toString === 'function' && 'toNumber' in (value as object)) {
      return Number((value as { toNumber: () => number }).toNumber());
    }
    return JSON.stringify(value);
  }
  return value;
};

const reviveRow = (row: SqliteRow): SqliteRow => {
  const revived: SqliteRow = { ...row };
  for (const [key, value] of Object.entries(revived)) {
    if (value == null) {
      continue;
    }
    if (TIMESTAMP_COLUMNS.has(key) && typeof value === 'string') {
      revived[key] = new Date(value);
      continue;
    }
    if (BOOLEAN_COLUMNS.has(key)) {
      revived[key] = Boolean(value);
      continue;
    }
    if (JSON_COLUMNS.has(key) && typeof value === 'string') {
      try {
        revived[key] = JSON.parse(value);
      } catch {
        revived[key] = value;
      }
    }
  }
  return revived;
};

const toResultSet = (rows: SqliteRow[]): SqliteResultSet => ({
  rows,
  rowLength: rows.length,
  first: () => rows[0] ?? null,
});

const appliedResult = (applied: boolean): SqliteResultSet =>
  toResultSet([{ '[applied]': applied }]);

/**
 * SQLite-backed replacement for the former Cassandra service.
 *
 * Repositories still issue the original CQL-shaped statements. This helper
 * translates those statements onto SQLite tables in the same database file
 * used by Prisma.
 */
class CassandraService {
  private db: Database.Database | null = null;
  private isConnected = false;
  private isEnabled = false;

  constructor() {
    this.isEnabled = true;
  }

  public async connect(): Promise<void> {
    if (!this.isEnabled || this.isReady()) {
      return;
    }

    const sqlitePath = resolveSqlitePath();
    this.db = new Database(sqlitePath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('busy_timeout = 5000');
    this.db.exec(SQLITE_DOCUMENT_SCHEMA);
    this.isConnected = true;
    logger?.info({ sqlitePath }, 'SQLite document store connected');
  }

  public async disconnect(): Promise<void> {
    if (!this.db) {
      return;
    }
    this.db.close();
    this.db = null;
    this.isConnected = false;
  }

  public isCassandraEnabled(): boolean {
    return this.isEnabled;
  }

  public isReady(): boolean {
    return this.isEnabled && this.isConnected && this.db !== null;
  }

  public getClient(): Database.Database {
    if (!this.db) {
      throw new Error('SQLite document store is not connected');
    }
    return this.db;
  }

  public async execute(
    query: string,
    params?: ExecuteParams,
    _options?: ExecuteOptions
  ): Promise<SqliteResultSet> {
    return this.run(query, params);
  }

  public async batch(
    queries: Array<{ query: string; params?: ExecuteParams }>,
    _options?: ExecuteOptions
  ): Promise<SqliteResultSet> {
    const db = this.getClient();
    const runBatch = db.transaction(() => {
      for (const statement of queries) {
        this.run(statement.query, statement.params);
      }
    });
    runBatch();
    return toResultSet([]);
  }

  private normalizeParams(params?: ExecuteParams): unknown[] {
    if (!params) {
      return [];
    }
    const values = Array.isArray(params) ? params : Object.values(params);
    return values.map((value) => (Array.isArray(value) ? value : serializeValue(value)));
  }

  private expandInClause(query: string, params: unknown[]): { sql: string; params: unknown[] } {
    if (!/\bIN\s+\?/i.test(query)) {
      return { sql: query, params: params.map(serializeValue) };
    }

    const inMatch = query.match(/^(.*\bIN\s+)\?([\s\S]*)$/i);
    if (!inMatch) {
      return { sql: query, params: params.map(serializeValue) };
    }

    const inParamIndex = (inMatch[1].match(/\?/g) ?? []).length;
    const list = params[inParamIndex];
    if (!Array.isArray(list)) {
      return { sql: query, params: params.map(serializeValue) };
    }

    const placeholders = list.length > 0 ? `(${list.map(() => '?').join(', ')})` : '(NULL)';
    const expandedSql = `${inMatch[1]}${placeholders}${inMatch[2]}`;
    const expandedParams = [
      ...params.slice(0, inParamIndex),
      ...list,
      ...params.slice(inParamIndex + 1),
    ].map(serializeValue);
    return { sql: expandedSql, params: expandedParams };
  }

  private applyDefaultOrder(sql: string): string {
    if (/\bORDER\s+BY\b/i.test(sql) || !/^\s*SELECT\b/i.test(sql)) {
      return sql;
    }
    const tableMatch = sql.match(/\bFROM\s+([a-z0-9_]+)/i);
    const table = tableMatch?.[1];
    if (!table || !DEFAULT_ORDER[table]) {
      return sql;
    }
    if (/\bLIMIT\b/i.test(sql)) {
      return sql.replace(/\bLIMIT\b/i, `ORDER BY ${DEFAULT_ORDER[table]} LIMIT`);
    }
    return `${sql} ORDER BY ${DEFAULT_ORDER[table]}`;
  }

  private run(query: string, params?: ExecuteParams): SqliteResultSet {
    const db = this.getClient();
    const normalized = query.replace(/\s+/g, ' ').trim();
    const bound = this.normalizeParams(params);
    const expanded = this.expandInClause(normalized, bound);
    let sql = expanded.sql.replace(/;$/, '');

    const ifNotExists = /\bIF NOT EXISTS\b/i.test(sql);
    const ifCondition = sql.match(/\bIF\s+(.+)$/i);
    sql = sql.replace(/\s+IF NOT EXISTS\b/i, '').replace(/\s+IF\s+.+$/i, '');

    if (/^\s*INSERT\b/i.test(sql)) {
      if (ifNotExists) {
        sql = sql.replace(/^\s*INSERT\s+INTO/i, 'INSERT OR IGNORE INTO');
        const result = db.prepare(sql).run(...expanded.params);
        return appliedResult(result.changes > 0);
      }
      sql = sql.replace(/^\s*INSERT\s+INTO/i, 'INSERT OR REPLACE INTO');
      db.prepare(sql).run(...expanded.params);
      return toResultSet([]);
    }

    if (/^\s*UPDATE\b/i.test(sql) && ifCondition) {
      const condition = ifCondition[1].trim();
      const conditionMatch = condition.match(/^([a-z0-9_]+)\s*=\s*\?$/i);
      if (!conditionMatch) {
        throw new Error(`Unsupported SQLite conditional update: ${query}`);
      }
      sql = `${sql} AND ${conditionMatch[1]} = ?`;
      const result = db.prepare(sql).run(...expanded.params);
      return appliedResult(result.changes > 0);
    }

    if (/^\s*SELECT\b/i.test(sql)) {
      sql = this.applyDefaultOrder(sql);
      const rows = (db.prepare(sql).all(...expanded.params) as SqliteRow[]).map(reviveRow);
      return toResultSet(rows);
    }

    db.prepare(sql).run(...expanded.params);
    return toResultSet([]);
  }
}

export default new CassandraService();
