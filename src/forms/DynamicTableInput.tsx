import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { Button } from '@/components/shared/Button'
import { Input } from '@/components/shared/Input'
import { buildEmptyTableRow, normalizeTableRows, tableColumnKey } from '@/forms/tableFieldUtils'
import styles from './DynamicTableInput.module.css'

type DynamicTableInputProps = {
  name: string
  columns: string[]
  className?: string
  /** Changes when parent initialData/form reset changes — re-binds stored table JSON to inputs. */
  resetKey?: string
  /** Raw table value from the API record (edit mode). */
  seedRows?: unknown
}

export function DynamicTableInput({ name, columns, className, resetKey, seedRows }: DynamicTableInputProps) {
  const form = useFormContext()
  const { watch, setValue, register } = form
  const rows = (watch(name) as Record<string, string>[] | undefined) ?? []

  useEffect(() => {
    register(name)
  }, [name, register])

  useEffect(() => {
    if (resetKey === undefined || seedRows == null) return
    const normalized = normalizeTableRows(columns, seedRows)
    const hasData = normalized.some((row) => Object.values(row).some((cell) => String(cell).trim() !== ''))
    if (!hasData) return
    setValue(name, normalized, { shouldValidate: false, shouldDirty: false })
  }, [resetKey, seedRows, columns, name, setValue])

  const activeColumns = columns.map((column) => ({ label: column.trim(), key: tableColumnKey(column) })).filter((column) => column.key)

  if (activeColumns.length === 0) {
    return <p className={styles.empty}>Configure at least one table column in the form builder.</p>
  }

  const displayRows = rows.length > 0 ? rows : [buildEmptyTableRow(columns)]

  function replaceRows(next: Record<string, string>[]) {
    setValue(name, next, { shouldDirty: true, shouldValidate: true, shouldTouch: true })
  }

  function updateCell(rowIndex: number, columnKey: string, value: string) {
    const base = (form.getValues(name) as Record<string, string>[] | undefined) ?? displayRows
    const next = base.map((row, index) => (index === rowIndex ? { ...row, [columnKey]: value } : row))
    replaceRows(next)
  }

  return (
    <div className={[styles.wrap, className].filter(Boolean).join(' ')}>
      <table className={styles.table}>
        <thead>
          <tr>
            {activeColumns.map((column) => (
              <th key={column.key} scope="col">{column.label}</th>
            ))}
            <th scope="col" className={styles.actionsHead}><span className={styles.srOnly}>Row actions</span></th>
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, rowIndex) => (
            <tr key={`${name}-row-${rowIndex}`}>
              {activeColumns.map((column) => (
                <td key={column.key}>
                  <Input
                    aria-label={`${column.label}, row ${rowIndex + 1}`}
                    value={row[column.key] ?? ''}
                    onChange={(event) => updateCell(rowIndex, column.key, event.target.value)}
                  />
                </td>
              ))}
              <td className={styles.actionsCell}>
                {displayRows.length > 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      replaceRows(displayRows.filter((__, index) => index !== rowIndex))
                    }}
                  >
                    Remove
                  </Button>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => replaceRows([...displayRows, buildEmptyTableRow(columns)])}
      >
        Add row
      </Button>
    </div>
  )
}
