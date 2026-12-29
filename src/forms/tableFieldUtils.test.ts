import { describe, expect, it } from 'vitest'
import { buildEmptyTableRow, mapTableFieldsForSubmit, normalizeTableColumns, normalizeTableRows, tableColumnKey } from './tableFieldUtils'
import type { DynamicFieldConfig } from './dynamicFormTypes'

describe('tableFieldUtils', () => {
  it('builds stable column keys from display names', () => {
    expect(tableColumnKey('Display Name')).toBe('display_name')
    expect(tableColumnKey('Price')).toBe('price')
  })

  it('creates an empty row object for each configured column', () => {
    expect(buildEmptyTableRow(['Display Name', 'Price', 'Storage'])).toEqual({
      display_name: '',
      price: '',
      storage: '',
    })
  })

  it('normalizes table column definitions from strings or labels', () => {
    expect(normalizeTableColumns(['Display Name', '', { label: 'Price' }])).toEqual(['Display Name', 'Price'])
  })

  it('hydrates stored JSON rows using column keys', () => {
    expect(normalizeTableRows(
      ['Name', 'Price', 'Qty'],
      [{ name: 'Small', price: 100, qty: 2 }],
    )).toEqual([{ name: 'Small', price: '100', qty: '2' }])
  })

  it('parses JSON strings returned by some APIs', () => {
    expect(normalizeTableRows(
      ['Name', 'Price', 'Qty'],
      JSON.stringify([{ name: 'Small', price: '100', qty: '2' }]),
    )).toEqual([{ name: 'Small', price: '100', qty: '2' }])
  })

  it('maps table fields for submit and drops blank rows', () => {
    const fields: DynamicFieldConfig[] = [{
      name: 'table',
      label: 'Table',
      type: 'table',
      tableColumns: ['Name', 'Price', 'Qty'],
    }]
    expect(mapTableFieldsForSubmit(fields, {
      table: [
        { name: 'Small', price: '100', qty: '2' },
        { name: '', price: '', qty: '' },
      ],
    })).toEqual({
      table: [{ name: 'Small', price: '100', qty: '2' }],
    })
  })
})
