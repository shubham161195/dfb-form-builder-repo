import { useRef, useState } from 'react'
import { Button } from '@/components/shared/Button'
import { downloadCsv } from './catalogCsv'
import styles from './AdminFormBuilder.module.css'

export type CsvImportResult = {
  imported: number
  failures: Array<{ rowNumber: number; message: string }>
}

type CsvCatalogToolsProps = {
  demoFilename: string
  exportFilename: string
  demoRows: string[][]
  exportRows: string[][]
  onImport: (file: File) => Promise<CsvImportResult>
}

export function CsvCatalogTools({ demoFilename, exportFilename, demoRows, exportRows, onImport }: CsvCatalogToolsProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<CsvImportResult | null>(null)
  const [error, setError] = useState('')

  async function importFile(file?: File) {
    if (!file) return
    setPending(true)
    setResult(null)
    setError('')
    try {
      setResult(await onImport(file))
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : 'Unable to import CSV')
    } finally {
      setPending(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <div>
      <div className={styles.csvTools}>
        <Button size="sm" variant="secondary" onClick={() => downloadCsv(demoFilename, demoRows)}>
          Download demo CSV
        </Button>
        <Button size="sm" variant="secondary" onClick={() => downloadCsv(exportFilename, exportRows)}>
          Export CSV
        </Button>
        <Button size="sm" variant="secondary" disabled={pending} loading={pending} onClick={() => fileInput.current?.click()}>
          {pending ? 'Importing CSV' : 'Import CSV'}
        </Button>
        <input
          ref={fileInput}
          className={styles.fileInput}
          type="file"
          accept=".csv,text/csv"
          aria-label="Choose CSV file to import"
          disabled={pending}
          onChange={(event) => void importFile(event.currentTarget.files?.[0])}
        />
      </div>
      {result ? (
        <div className={styles.csvResult} role={result.failures.length ? 'alert' : 'status'}>
          <p>Imported {result.imported} row(s); {result.failures.length} row(s) failed.</p>
          {result.failures.length ? (
            <ul>{result.failures.map((failure) => <li key={`${failure.rowNumber}-${failure.message}`}>Row {failure.rowNumber}: {failure.message}</li>)}</ul>
          ) : null}
        </div>
      ) : null}
      {error ? <p className={styles.csvError} role="alert">{error}</p> : null}
    </div>
  )
}
