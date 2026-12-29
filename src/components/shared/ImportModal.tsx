import { useState } from 'react'
import { Button } from '@/components/shared/Button'
import { Modal } from '@/components/shared/Modal'
import { Select } from '@/components/shared/Select'
import type { ImportSummary } from '@/types'
import styles from './ImportModal.module.css'

export type ImportTemplateFormat = 'csv' | 'xlsx'

type ImportModalProps = {
  open: boolean
  /** Plural display name used in copy, e.g. "Branches". */
  moduleLabel: string
  onClose: () => void
  onDownloadTemplate: (format: ImportTemplateFormat) => void | Promise<void>
  downloadingTemplate?: boolean
  onImport: (file: File) => Promise<ImportSummary>
  importing?: boolean
}

/**
 * Generic bulk-import UI reused by every module's "Import" button: download a CSV/Excel
 * template, upload a filled-in one, and show the resulting per-row summary. The template/upload
 * requests themselves are module-specific (passed in as `onDownloadTemplate`/`onImport`) — this
 * component only owns the file picker and result rendering.
 */
export function ImportModal({
  open,
  moduleLabel,
  onClose,
  onDownloadTemplate,
  downloadingTemplate = false,
  onImport,
  importing = false,
}: ImportModalProps) {
  const [format, setFormat] = useState<ImportTemplateFormat>('csv')
  const [file, setFile] = useState<File | null>(null)
  const [summary, setSummary] = useState<ImportSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setFile(null)
    setSummary(null)
    setError(null)
  }

  function handleClose() {
    if (importing) {
      return
    }
    reset()
    onClose()
  }

  function handleFileChange(nextFile: File | null) {
    setFile(nextFile)
    setSummary(null)
    setError(null)
  }

  async function handleImport() {
    if (!file) {
      return
    }
    setError(null)
    try {
      const result = await onImport(file)
      setSummary(result)
      setFile(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed. Please try again.')
    }
  }

  return (
    <Modal open={open} title={`Import ${moduleLabel}`} onClose={handleClose} size="lg">
      <div className={styles.section}>
        <p className={styles.hint}>Download a template, fill it in, then upload it below. Existing records are matched and updated; new ones are created.</p>
        <div className={styles.templateRow}>
          <Select value={format} onChange={(event) => setFormat(event.target.value as ImportTemplateFormat)} aria-label="Template format">
            <option value="csv">CSV</option>
            <option value="xlsx">Excel (.xlsx)</option>
          </Select>
          <Button type="button" variant="secondary" loading={downloadingTemplate} onClick={() => void onDownloadTemplate(format)}>
            Download template
          </Button>
        </div>
      </div>

      <div className={styles.section}>
        <label className={styles.fileLabel}>
          <span className={styles.fileLabelText}>File to import (CSV or .xlsx, max 5 MB)</span>
          <input
            type="file"
            accept=".csv,.xlsx"
            disabled={importing}
            onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}

      {summary ? (
        <div className={styles.summary}>
          <div className={styles.summaryGrid}>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>Total</span>
              <span className={styles.summaryValue}>{summary.total}</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>Created</span>
              <span className={styles.summaryValue}>{summary.created}</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>Updated</span>
              <span className={styles.summaryValue}>{summary.updated}</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>Pending</span>
              <span className={styles.summaryValue}>{summary.pending}</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>Failed</span>
              <span className={[styles.summaryValue, summary.failed > 0 ? styles.summaryValueDanger : ''].join(' ')}>
                {summary.failed}
              </span>
            </div>
          </div>

          {summary.errors.length > 0 ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Row</th>
                    <th scope="col">Error</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.errors.map((rowError, index) => (
                    <tr key={`${rowError.row}-${index}`}>
                      <td>{rowError.row}</td>
                      <td>{rowError.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={handleClose} disabled={importing}>
          {summary ? 'Close' : 'Cancel'}
        </Button>
        {!summary ? (
          <Button type="button" variant="primary" loading={importing} disabled={!file} onClick={() => void handleImport()}>
            Upload
          </Button>
        ) : null}
      </div>
    </Modal>
  )
}
