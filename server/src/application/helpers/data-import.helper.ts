import ExcelJS from 'exceljs';

import type { ImportColumnDef, ImportResultDTO } from '@application/dtos/data-import.dto';

/** Maximum number of data rows allowed in a single import file. */
export const IMPORT_MAX_ROWS = 5000;
/** Maximum import file size in bytes. */
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Create an empty import result summary for the given row count.
 *
 * @param total
 * @returns zeroed import result DTO
 */
export function createEmptyImportResult(total: number): ImportResultDTO {
  return {
    total,
    created: 0,
    updated: 0,
    pending: 0,
    failed: 0,
    errors: [],
  };
}

/**
 * Detect whether an uploaded import file is CSV or XLSX.
 *
 * @param filename
 * @param mime
 * @returns `'csv'` or `'xlsx'`
 */
export function detectImportFormat(filename: string, mime?: string): 'csv' | 'xlsx' {
  const lowerName = filename.toLowerCase();
  const lowerMime = (mime || '').toLowerCase();

  if (
    lowerName.endsWith('.xlsx') ||
    lowerMime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) {
    return 'xlsx';
  }

  return 'csv';
}

/**
 * Enforce import file size and row-count limits.
 *
 * @param byteLength
 * @param rowCount
 */
export function assertWithinImportLimits(byteLength: number, rowCount: number): void {
  if (byteLength > IMPORT_MAX_BYTES) {
    throw new Error(`Import file exceeds maximum size of ${IMPORT_MAX_BYTES / (1024 * 1024)} MB`);
  }
  if (rowCount > IMPORT_MAX_ROWS) {
    throw new Error(`Import exceeds maximum of ${IMPORT_MAX_ROWS} data rows`);
  }
}

/**
 * Verify parsed import rows include all required column headers.
 *
 * @param rows
 * @param requiredKeys
 */
export function assertImportHeaders(
  rows: Record<string, string>[],
  requiredKeys: string[]
): void {
  if (rows.length === 0) {
    throw new Error(`Missing required headers: ${requiredKeys.join(', ')}`);
  }

  const present = new Set(Object.keys(rows[0]));
  const missing = requiredKeys.filter((key) => !present.has(key));
  if (missing.length > 0) {
    throw new Error(`Missing required headers: ${missing.join(', ')}`);
  }
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '_');
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (char === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}

function parseCsvBuffer(buffer: Buffer): Record<string, string>[] {
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    return [];
  }

  const headers = parseCsvLine(lines[0]).map(normalizeHeader);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      if (!header) {
        return;
      }
      row[header] = (values[index] ?? '').trim();
    });
    rows.push(row);
  }

  return rows;
}

async function parseXlsxBuffer(buffer: Buffer): Promise<Record<string, string>[]> {
  const workbook = new ExcelJS.Workbook();
  // ExcelJS typings expect ArrayBuffer-like input; Buffer is accepted at runtime.
  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return [];
  }

  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    headers[colNumber - 1] = normalizeHeader(String(cell.value ?? ''));
  });

  const rows: Record<string, string>[] = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) {
      return;
    }
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      if (!header) {
        return;
      }
      const cell = row.getCell(index + 1);
      const raw = cell.value;
      record[header] =
        raw === null || raw === undefined
          ? ''
          : typeof raw === 'object' && 'text' in (raw as object)
            ? String((raw as { text: string }).text).trim()
            : String(raw).trim();
    });
    rows.push(record);
  });

  return rows;
}

/**
 * Parse a CSV or XLSX import buffer into normalized row records.
 *
 * @param buffer
 * @param filenameOrMime
 * @returns parsed row objects keyed by normalized headers
 */
export async function parseImportFile(
  buffer: Buffer,
  filenameOrMime: string
): Promise<Record<string, string>[]> {
  const format = detectImportFormat(filenameOrMime, filenameOrMime.includes('/') ? filenameOrMime : undefined);
  if (format === 'xlsx') {
    return parseXlsxBuffer(buffer);
  }
  return parseCsvBuffer(buffer);
}

/**
 * Build a CSV or XLSX import template with headers and sample row.
 *
 * @param columns
 * @param format
 * @param sheetName
 * @returns buffer, content type, and download filename
 */
export async function buildImportTemplateBuffer(
  columns: ImportColumnDef[],
  format: 'csv' | 'xlsx',
  sheetName: string
): Promise<{ buffer: Buffer; contentType: string; filename: string }> {
  const safeName = sheetName.replace(/[^a-zA-Z0-9-_]/g, '_').toLowerCase() || 'import';

  if (format === 'csv') {
    const header = columns.map((c) => c.key).join(',');
    const sample = columns.map((c) => {
      const value = c.sample ?? '';
      return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
    }).join(',');
    const content = `${header}\n${sample}\n`;
    return {
      buffer: Buffer.from(content, 'utf8'),
      contentType: 'text/csv; charset=utf-8',
      filename: `${safeName}-import-template.csv`,
    };
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName || 'Import');
  sheet.columns = columns.map((column) => ({
    header: column.key,
    key: column.key,
    width: Math.max(14, column.key.length + 4),
  }));
  const sampleRow: Record<string, string> = {};
  columns.forEach((column) => {
    sampleRow[column.key] = column.sample;
  });
  sheet.addRow(sampleRow);

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename: `${safeName}-import-template.xlsx`,
  };
}

/**
 * Find duplicate business keys within a single import file.
 *
 * @param items
 * @param keyFn
 * @returns map of row index to duplicate error message
 */
export function findDuplicateKeysInFile<T>(
  items: T[],
  keyFn: (item: T, index: number) => string
): Map<number, string> {
  const seen = new Map<string, number>();
  const duplicates = new Map<number, string>();

  items.forEach((item, index) => {
    const key = keyFn(item, index);
    if (!key) {
      return;
    }
    if (seen.has(key)) {
      duplicates.set(index, `Duplicate key in file: ${key}`);
    } else {
      seen.set(key, index);
    }
  });

  return duplicates;
}
