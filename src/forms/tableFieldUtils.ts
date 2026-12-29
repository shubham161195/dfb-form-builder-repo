import type { DynamicFieldConfig } from '@/forms/dynamicFormTypes'

/** Normalizes a table column display name into a stable JSON object key. */
export function tableColumnKey(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return ''
  return trimmed
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase() || trimmed
}

export function buildEmptyTableRow(columns: string[]): Record<string, string> {
  return columns.reduce<Record<string, string>>((row, column) => {
    const key = tableColumnKey(column)
    if (key) row[key] = ''
    return row
  }, {})
}

export function normalizeTableColumns(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const record = item as Record<string, unknown>
        if (typeof record.name === 'string') return record.name.trim()
        if (typeof record.label === 'string') return record.label.trim()
      }
      return ''
    })
    .filter(Boolean)
}

function parseTableFieldValue(value: unknown): unknown[] | null {
  if (value == null || value === '') return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    try {
      const parsed = JSON.parse(trimmed) as unknown
      return Array.isArray(parsed) ? parsed : null
    } catch {
      return null
    }
  }
  return Array.isArray(value) ? value : null
}

function readStoredCellValue(record: Record<string, unknown>, columnKey: string, columnLabel: string): string {
  const direct = record[columnKey] ?? record[columnLabel]
  if (direct !== undefined && direct !== null) return String(direct)

  const target = columnKey.toLowerCase()
  const match = Object.entries(record).find(([key]) => key.toLowerCase() === target)
  return match ? String(match[1] ?? '') : ''
}

/** Maps API/DB table JSON into row objects the form controls can bind to. */
export function normalizeTableRows(columns: string[], value: unknown): Record<string, string>[] {
  const parsed = parseTableFieldValue(value)
  if (!parsed?.length) return columns.length ? [buildEmptyTableRow(columns)] : []

  const keys = columns.map((column) => ({ label: column, key: tableColumnKey(column) })).filter((column) => column.key)

  return parsed
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
    .map((record) => keys.reduce<Record<string, string>>((row, column) => {
      row[column.key] = readStoredCellValue(record, column.key, column.label)
      return row
    }, {}))
}

/** Ensures table JSON is present and normalized in API submit payloads. */
export function mapTableFieldsForSubmit(
  fields: DynamicFieldConfig[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const result = { ...values }

  for (const field of fields) {
    if (field.type !== 'table') continue
    const columns = field.tableColumns ?? []
    const rows = normalizeTableRows(columns, values[field.name]).filter((row) =>
      Object.values(row).some((cell) => String(cell).trim() !== ''),
    )
    result[field.name] = rows
  }

  return result
}
