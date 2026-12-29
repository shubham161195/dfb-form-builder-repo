import { describe, expect, it } from 'vitest'
import { parseCsv, parseCsvRecords, serializeCsv } from './catalogCsv'

describe('catalog CSV helpers', () => {
  it('round-trips commas, quotes, and line breaks in quoted cells', () => {
    const rows = [
      ['name', 'description'],
      ['Text', 'Accepts, commas and "quotes"\nwith line breaks'],
    ]
    expect(parseCsv(serializeCsv(rows))).toEqual(rows)
  })

  it('parses BOM-prefixed headers case-insensitively and skips blank lines', () => {
    expect(parseCsvRecords('\uFEFFName,Code\r\nText,text\r\n\r\n', ['name', 'code'])).toEqual([
      { rowNumber: 2, values: { name: 'Text', code: 'text' } },
    ])
  })

  it('reports missing columns, duplicate columns, and invalid row widths', () => {
    expect(() => parseCsvRecords('name\nText', ['name', 'code'])).toThrow('missing required column(s): code')
    expect(() => parseCsvRecords('name,NAME\nText,Text', ['name'])).toThrow('duplicate header "name"')
    expect(() => parseCsvRecords('name,code\nText', ['name', 'code'])).toThrow('row 2 has 1 values; expected 2')
  })

  it('rejects unterminated quoted values', () => {
    expect(() => parseCsvRecords('"name\nText', ['name'])).toThrow('unterminated quoted value')
  })
})
