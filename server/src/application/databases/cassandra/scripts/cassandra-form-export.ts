import { mkdirSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';

import { SqliteScriptClient } from '@application/databases/sqlite/sqlite-script-client';

const OUTPUT_DIRECTORY = resolve(process.cwd(), 'data', 'form-migration');

type ExportTableConfig = {
  table: string;
  file: string;
  columns: string[];
  query: string;
};

const TABLE_CONFIGS: ExportTableConfig[] = [
  {
    table: 'dynamic_input_type_by_id',
    file: 'input-types.csv',
    columns: [
      'id',
      'code',
      'label',
      'description',
      'icon',
      'supported_attributes',
      'active',
      'created_at',
      'updated_at',
      'document',
    ],
    query: 'SELECT id, code, label, description, icon, supported_attributes, active, created_at, updated_at, document FROM dynamic_input_type_by_id',
  },
  {
    table: 'dynamic_validation_by_id',
    file: 'validations.csv',
    columns: [
      'id',
      'code',
      'label',
      'data_type',
      'config_schema',
      'message',
      'active',
      'created_at',
      'updated_at',
      'document',
    ],
    query: 'SELECT id, code, label, data_type, config_schema, message, active, created_at, updated_at, document FROM dynamic_validation_by_id',
  },
  {
    table: 'dynamic_form_by_id',
    file: 'forms.csv',
    columns: ['id', 'status', 'updated_at', 'document'],
    query: 'SELECT id, status, updated_at, document FROM dynamic_form_by_id',
  },
  {
    table: 'dynamic_form_by_status',
    file: 'form-status.csv',
    columns: ['status', 'id', 'updated_at', 'document'],
    query: 'SELECT status, id, updated_at, document FROM dynamic_form_by_status',
  },
  {
    table: 'dynamic_form_version_by_form',
    file: 'form-versions.csv',
    columns: ['form_id', 'version', 'published_at', 'document'],
    query: 'SELECT form_id, version, published_at, document FROM dynamic_form_version_by_form',
  },
];

function escapeCsv(value: unknown): string {
  let result = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(result)) {
    result = `"${result.replace(/"/g, '""')}"`;
  }
  return result;
}

function formatRow(row: Record<string, unknown>, columns: string[]): string {
  return columns.map((column) => escapeCsv(row[column])).join(',');
}

function writeCsv(filePath: string, columns: string[], rows: Array<Record<string, unknown>>): void {
  const content = [columns.join(','), ...rows.map((row) => formatRow(row, columns))].join('\n') + '\n';
  writeFileSync(filePath, content, 'utf8');
}

async function exportTable(client: SqliteScriptClient, config: ExportTableConfig): Promise<number> {
  const result = await client.execute(config.query);
  const rows = result.rows as Array<Record<string, unknown>>;
  const filePath = join(OUTPUT_DIRECTORY, config.file);
  writeCsv(filePath, config.columns, rows);
  return rows.length;
}

async function main(): Promise<void> {
  const outputDirIndex = process.argv.indexOf('--output-dir');
  const outputDirectory =
    outputDirIndex >= 0 ? process.argv[outputDirIndex + 1] ?? OUTPUT_DIRECTORY : OUTPUT_DIRECTORY;
  mkdirSync(outputDirectory, { recursive: true });

  const client = new SqliteScriptClient();
  await client.connect();

  try {
    const results: Array<{ table: string; rows: number; file: string }> = [];
    for (const config of TABLE_CONFIGS) {
      const rows = await exportTable(client, config);
      results.push({ table: config.table, rows, file: config.file });
    }

    // eslint-disable-next-line no-console
    console.log(
      `SQLite form export complete: ${results.map((item) => `${item.table}=${item.rows}`).join(', ')}`
    );
    // eslint-disable-next-line no-console
    console.log(`Files written to ${outputDirectory}`);
  } finally {
    await client.shutdown();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  // eslint-disable-next-line no-console
  console.error(`SQLite form export failed: ${message}`);
  process.exitCode = 1;
});
