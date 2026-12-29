/**
 * Write an HTML view of the SQLite schema, similar to browsing collections in MongoDB Compass.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';

const sqlitePath = process.env.SQLITE_PATH?.trim()
  ? path.resolve(process.env.SQLITE_PATH.trim())
  : path.resolve(process.cwd(), 'data', 'becafe.sqlite');

const outputPath = path.resolve(process.cwd(), 'data', 'db-architecture.html');

type ColumnInfo = {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
};

type ForeignKeyInfo = {
  id: number;
  table: string;
  from: string;
  to: string;
};

const db = new Database(sqlitePath, { readonly: true });
const tables = db
  .prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  )
  .all() as Array<{ name: string }>;

const sections = tables.map((table) => {
  const columns = db.prepare(`PRAGMA table_info("${table.name}")`).all() as ColumnInfo[];
  const foreignKeys = db.prepare(`PRAGMA foreign_key_list("${table.name}")`).all() as ForeignKeyInfo[];
  const count = db.prepare(`SELECT COUNT(*) AS count FROM "${table.name}"`).get() as { count: number };
  const columnRows = columns
    .map(
      (column) => `<tr>
        <td>${column.name}</td>
        <td>${column.type || 'TEXT'}</td>
        <td>${column.pk ? 'PK' : ''}</td>
        <td>${column.notnull ? 'YES' : ''}</td>
        <td>${column.dflt_value ?? ''}</td>
      </tr>`
    )
    .join('');
  const fkRows =
    foreignKeys.length === 0
      ? '<p class="muted">No foreign keys</p>'
      : `<ul>${foreignKeys
          .map((fk) => `<li>${fk.from} → ${fk.table}.${fk.to}</li>`)
          .join('')}</ul>`;

  return `<section>
    <h2>${table.name} <span>${count.count} rows</span></h2>
    <table>
      <thead><tr><th>Column</th><th>Type</th><th>Key</th><th>Required</th><th>Default</th></tr></thead>
      <tbody>${columnRows}</tbody>
    </table>
    ${fkRows}
  </section>`;
});

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>BeCafe SQLite architecture</title>
  <style>
    body { font-family: Segoe UI, sans-serif; margin: 24px; color: #1f2937; background: #f8fafc; }
    h1 { margin-bottom: 4px; }
    .muted { color: #64748b; }
    section { background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin: 16px 0; }
    h2 { margin: 0 0 12px; font-size: 18px; }
    h2 span { color: #64748b; font-weight: 500; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 8px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
    th { background: #f1f5f9; }
  </style>
</head>
<body>
  <h1>SQLite database architecture</h1>
  <p class="muted">${sqlitePath}</p>
  <p>${tables.length} tables</p>
  ${sections.join('\n')}
</body>
</html>`;

mkdirSync(path.dirname(outputPath), { recursive: true });
writeFileSync(outputPath, html, 'utf8');
db.close();

// eslint-disable-next-line no-console
console.log(`Database architecture written to ${outputPath}`);
