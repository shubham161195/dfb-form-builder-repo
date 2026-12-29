export type CsvRecord = {
  rowNumber: number
  values: Record<string, string>
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false
  let closedQuote = false
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]

    if (quoted) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          value += '"'
          index += 1
        } else {
          quoted = false
          closedQuote = true
        }
      } else {
        value += character
      }
      continue
    }

    if (closedQuote && character !== ',' && character !== '\r' && character !== '\n' && character !== ' ' && character !== '\t') {
      throw new Error(`Unexpected character after a quoted CSV value at character ${index + 1}`)
    }
    if (character === ' ' || character === '\t') {
      if (closedQuote) continue
      value += character
    } else if (character === '"' && value.trim() === '') {
      value = ''
      quoted = true
    } else if (character === ',') {
      row.push(value)
      value = ''
      closedQuote = false
    } else if (character === '\r' || character === '\n') {
      if (character === '\r' && source[index + 1] === '\n') index += 1
      row.push(value)
      if (row.some((cell) => cell.trim())) rows.push(row)
      row = []
      value = ''
      closedQuote = false
    } else {
      value += character
    }
  }

  if (quoted) throw new Error('CSV contains an unterminated quoted value')
  row.push(value)
  if (row.some((cell) => cell.trim())) rows.push(row)
  return rows
}

export function parseCsvRecords(text: string, requiredHeaders: string[]): CsvRecord[] {
  const rows = parseCsv(text)
  if (rows.length < 2) throw new Error('CSV must include a header row and at least one data row')

  const headers = rows[0].map((header) => header.trim())
  const normalizedHeaders = headers.map((header) => header.toLowerCase())
  if (normalizedHeaders.some((header) => !header)) throw new Error('CSV header names cannot be empty')

  const duplicateHeader = normalizedHeaders.find((header, index) => normalizedHeaders.indexOf(header) !== index)
  if (duplicateHeader) throw new Error(`CSV contains duplicate header "${duplicateHeader}"`)

  const missingHeaders = requiredHeaders.filter((header) => !normalizedHeaders.includes(header.toLowerCase()))
  if (missingHeaders.length) throw new Error(`CSV is missing required column(s): ${missingHeaders.join(', ')}`)

  return rows.slice(1).map((cells, index) => {
    if (cells.length !== headers.length) {
      throw new Error(`CSV row ${index + 2} has ${cells.length} values; expected ${headers.length}`)
    }
    return {
      rowNumber: index + 2,
      values: Object.fromEntries(headers.map((header, column) => [header.toLowerCase(), cells[column].trim()])),
    }
  })
}

export function serializeCsv(rows: string[][]): string {
  return rows
    .map((row) => row.map((value) => {
      const cell = String(value ?? '')
      return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
    }).join(','))
    .join('\r\n')
}

export function downloadCsv(filename: string, rows: string[][]): void {
  const blob = new Blob([`\uFEFF${serializeCsv(rows)}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
