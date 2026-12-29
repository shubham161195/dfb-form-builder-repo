import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';

import { SqliteScriptClient } from '@application/databases/sqlite/sqlite-script-client';

const DATA_DIRECTORY = resolve(process.cwd(), 'data', 'form-migration');

type CsvRow = Record<string, string>;

type SeedTableConfig = {
  table: string;
  file: string;
  requiredFields: string[];
  insertQuery: string;
};

const TABLE_CONFIGS: SeedTableConfig[] = [
  {
    table: 'dynamic_input_type_by_id',
    file: 'input-types.csv',
    requiredFields: [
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
    insertQuery:
      'INSERT INTO dynamic_input_type_by_id (id, code, label, description, icon, supported_attributes, active, created_at, updated_at, document) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) IF NOT EXISTS',
  },
  {
    table: 'dynamic_validation_by_id',
    file: 'validations.csv',
    requiredFields: [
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
    insertQuery:
      'INSERT INTO dynamic_validation_by_id (id, code, label, data_type, config_schema, message, active, created_at, updated_at, document) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  },
  {
    table: 'dynamic_form_by_id',
    file: 'forms.csv',
    requiredFields: ['id', 'status', 'updated_at', 'document'],
    insertQuery: 'INSERT INTO dynamic_form_by_id (id, status, updated_at, document) VALUES (?, ?, ?, ?)',
  },
  {
    table: 'dynamic_form_by_status',
    file: 'form-status.csv',
    requiredFields: ['status', 'id', 'updated_at', 'document'],
    insertQuery: 'INSERT INTO dynamic_form_by_status (status, id, updated_at, document) VALUES (?, ?, ?, ?)',
  },
  {
    table: 'dynamic_form_version_by_form',
    file: 'form-versions.csv',
    requiredFields: ['form_id', 'version', 'published_at', 'document'],
    insertQuery:
      'INSERT INTO dynamic_form_version_by_form (form_id, version, published_at, document) VALUES (?, ?, ?, ?) IF NOT EXISTS',
  },
];

export function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const nextCharacter = line[index + 1];

    if (character === '"') {
      if (inQuotes && nextCharacter === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (character === ',' && !inQuotes) {
      cells.push(current);
      current = '';
    } else {
      current += character;
    }
  }

  cells.push(current);
  return cells;
}

export function parseCsvRows(contents: string, requiredFields: string[] = []): CsvRow[] {
  const lines = contents.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length < 2) {
    return [];
  }

  const header = parseCsvRow(lines[0]).map((value) => value.trim());
  const missingFields = requiredFields.filter((field) => !header.includes(field));
  if (missingFields.length > 0) {
    throw new Error(`CSV is missing required fields: ${missingFields.join(', ')}`);
  }

  const rows: CsvRow[] = [];
  for (const line of lines.slice(1)) {
    const values = parseCsvRow(line);
    if (values.length !== header.length) {
      throw new Error(`Malformed CSV row: ${line}`);
    }

    const row: CsvRow = {};
    for (let columnIndex = 0; columnIndex < header.length; columnIndex += 1) {
      row[header[columnIndex]] = values[columnIndex];
    }
    rows.push(row);
  }

  return rows;
}

export function stringifyCassandraValue(
  value: string,
  columnName = ''
): boolean | number | string | Date {
  if (value === '') {
    return '';
  }

  if (columnName === 'active') {
    return value.toLowerCase() === 'true';
  }

  if (columnName === 'version') {
    return Number(value);
  }

  if (columnName.endsWith('_at') || columnName === 'published_at') {
    return new Date(value);
  }

  return value;
}

function listExportFiles(directory: string): string[] {
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory)
    .filter((entry) => statSync(join(directory, entry)).isFile())
    .sort();
}

function readCsvFile(filePath: string, requiredFields: string[]): CsvRow[] {
  const content = readFileSync(filePath, 'utf8');
  const rows = parseCsvRows(content, requiredFields);
  if (rows.length === 0) {
    throw new Error(`No valid records found in ${filePath}`);
  }

  return rows;
}

function getTableRows(tableConfig: SeedTableConfig, dataDirectory: string): CsvRow[] {
  const filePath = join(dataDirectory, tableConfig.file);
  if (!existsSync(filePath)) {
    throw new Error(`Missing seed file: ${tableConfig.file}. Run the export command first.`);
  }

  return readCsvFile(filePath, tableConfig.requiredFields);
}

function getInsertParams(tableConfig: SeedTableConfig, row: CsvRow): unknown[] {
  return tableConfig.requiredFields.map((field) =>
    stringifyCassandraValue(row[field] ?? '', field)
  );
}

async function validateSeedFiles(dataDirectory: string): Promise<void> {
  const files = listExportFiles(dataDirectory);
  if (files.length === 0) {
    throw new Error(`No seed files found in ${dataDirectory}.`);
  }

  for (const tableConfig of TABLE_CONFIGS) {
    if (!files.includes(tableConfig.file)) {
      throw new Error(`Missing seed file: ${tableConfig.file}`);
    }
    getTableRows(tableConfig, dataDirectory);
  }
}

async function seedDatabase(
  client: SqliteScriptClient,
  dryRun: boolean,
  dataDirectory: string
): Promise<{ table: string; inserted: number; skipped: number }[]> {
  const result: { table: string; inserted: number; skipped: number }[] = [];

  for (const tableConfig of TABLE_CONFIGS) {
    const rows = getTableRows(tableConfig, dataDirectory);

    if (dryRun) {
      result.push({ table: tableConfig.table, inserted: rows.length, skipped: 0 });
      continue;
    }

    let inserted = 0;
    let skipped = 0;
    for (const row of rows) {
      const response = await client.execute(
        tableConfig.insertQuery,
        getInsertParams(tableConfig, row),
        { prepare: true }
      );
      const applied = response.first()?.['[applied]'];
      if (applied === true) {
        inserted += 1;
      } else {
        skipped += 1;
      }
    }

    result.push({ table: tableConfig.table, inserted, skipped });
  }

  return result;
}

async function verifyCounts(client: SqliteScriptClient): Promise<void> {
  for (const tableConfig of TABLE_CONFIGS) {
    const result = await client.execute(`SELECT COUNT(*) AS count FROM ${tableConfig.table}`);
    const count = Number(result.first()?.count ?? 0);
    if (count === 0) {
      throw new Error(`Seed verification failed: ${tableConfig.table} is empty.`);
    }
  }
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const reset = process.argv.includes('--reset');
  const dataDirIndex = process.argv.indexOf('--data-dir');
  const dataDirectory =
    dataDirIndex >= 0 && process.argv[dataDirIndex + 1]
      ? resolve(process.argv[dataDirIndex + 1])
      : DATA_DIRECTORY;

  if (!dataDirectory) {
    throw new Error('A data directory is required.');
  }

  if (dataDirectory !== DATA_DIRECTORY) {
    // eslint-disable-next-line no-console
    console.log(`Using custom data directory: ${dataDirectory}`);
  }

  if (!dryRun && reset) {
    // eslint-disable-next-line no-console
    console.log('Resetting dynamic form tables before import.');
  }

  await validateSeedFiles(dataDirectory);

  const client = new SqliteScriptClient();
  await client.connect();

  try {
    if (!dryRun && reset) {
      if (!process.argv.includes('--force')) {
        throw new Error('Reset requires --force. This operation truncates all form seed tables.');
      }
      for (const tableConfig of TABLE_CONFIGS) {
        await client.execute(`TRUNCATE ${tableConfig.table}`);
      }
    }

    const result = await seedDatabase(client, dryRun, dataDirectory);

    if (dryRun) {
      // eslint-disable-next-line no-console
      console.log(
        `Dry run: ${result.map((item) => `${item.table}=rows:${item.inserted}, skipped:${item.skipped}`).join(', ')}`
      );
      return;
    }

    await verifyCounts(client);

    // eslint-disable-next-line no-console
    console.log(
      `Seed complete: ${result.map((item) => `${item.table}=inserted:${item.inserted}, skipped:${item.skipped}`).join(', ')}`
    );
  } finally {
    await client.shutdown();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    // eslint-disable-next-line no-console
    console.error(`SQLite form seed failed: ${message}`);
    process.exitCode = 1;
  });
}
