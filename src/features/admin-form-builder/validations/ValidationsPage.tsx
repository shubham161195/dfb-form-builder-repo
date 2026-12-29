import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/shared/Button'
import { notificationService } from '@/services/notificationService'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Modal } from '@/components/shared/Modal'
import { adminFormBuilderApi } from '../api/adminFormBuilderApi'
import { adminFormBuilderKeys } from '../hooks/adminFormBuilderKeys'
import { useInputTypesQuery, useValidationsQuery } from '../hooks/useAdminFormBuilderQueries'
import { useDeleteValidationMutation, useSaveValidationMutation, useSetValidationStatusMutation } from '../hooks/useAdminFormBuilderMutations'
import type { ValidationDefinition } from '../types'
import { AdminModuleLayout } from '../shared/AdminModuleLayout'
import { EditorForm, EmptyState, Status, TextField } from '../shared/AdminPrimitives'
import { AdminQueryBoundary } from '../shared/AdminQueryBoundary'
import { CsvCatalogTools, type CsvImportResult } from '../shared/CsvCatalogTools'
import { parseCsvRecords } from '../shared/catalogCsv'
import styles from '../shared/AdminFormBuilder.module.css'

const validationDataTypes = ['string', 'number', 'boolean', 'date', 'array', 'object']
const validationCodes = ['required', 'minlength', 'maxlength', 'min', 'max', 'email', 'url', 'pattern', 'integer', 'phone', 'tel', 'mobile']
const emptyValidation = (): ValidationDefinition => ({ id: '', name: '', code: '', dataType: 'string', parameterSchema: '{"value":"number"}', defaultMessage: '', applicableInputTypes: [], status: 'active', createdAt: '', updatedAt: '' })
const validationHeaders = ['name', 'code', 'dataType', 'parameterSchema', 'defaultMessage', 'applicableInputTypes', 'status']
const validationDemoRows = [
  validationHeaders,
  ['Required', 'required', 'boolean', '{}', 'This field is required', 'text|select', 'active'],
]

function validationRows(items: ValidationDefinition[]) {
  return [
    validationHeaders,
    ...items.map((item) => [
      item.name,
      item.code,
      item.dataType,
      item.parameterSchema,
      item.defaultMessage,
      item.applicableInputTypes.join('|'),
      item.status,
    ]),
  ]
}

function rowError(error: unknown) {
  return error instanceof Error ? error.message : 'Request failed'
}

export default function ValidationsPage() {
  const queryClient = useQueryClient()
  const validationsQuery = useValidationsQuery()
  const inputTypesQuery = useInputTypesQuery()
  const saveMutation = useSaveValidationMutation()
  const statusMutation = useSetValidationStatusMutation()
  const deleteMutation = useDeleteValidationMutation()
  const validations = validationsQuery.data ?? []
  const inputTypes = inputTypesQuery.data ?? []
  const [editing, setEditing] = useState<ValidationDefinition | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ValidationDefinition | null>(null)

  async function importValidations(file: File): Promise<CsvImportResult> {
    const rows = parseCsvRecords(await file.text(), validationHeaders)
    const availableTypes = new Set(inputTypes.map((item) => item.code.toLowerCase()))
    const knownCodes = new Set(validations.map((item) => item.code.trim().toLowerCase()))
    const result: CsvImportResult = { imported: 0, failures: [] }

    for (const row of rows) {
      const { name, code, datatype, parameterschema, defaultmessage, applicableinputtypes, status } = row.values
      if (!name || !code || !datatype) {
        result.failures.push({ rowNumber: row.rowNumber, message: 'Name, code, and dataType are required' })
        continue
      }
      const normalizedCode = code.trim().toLowerCase()
      if (knownCodes.has(normalizedCode)) {
        result.failures.push({ rowNumber: row.rowNumber, message: `Duplicate validation code "${code.trim()}"` })
        continue
      }
      const rowStatus = (status || 'active').toLowerCase()
      if (rowStatus !== 'active' && rowStatus !== 'inactive') {
        result.failures.push({ rowNumber: row.rowNumber, message: 'Status must be active or inactive' })
        continue
      }

      let parameterSchema: unknown
      try {
        parameterSchema = JSON.parse(parameterschema || '{}')
      } catch {
        result.failures.push({ rowNumber: row.rowNumber, message: 'parameterSchema must contain valid JSON' })
        continue
      }
      if (!parameterSchema || typeof parameterSchema !== 'object' || Array.isArray(parameterSchema)) {
        result.failures.push({ rowNumber: row.rowNumber, message: 'parameterSchema must be a JSON object' })
        continue
      }

      const applicableInputTypes = (applicableinputtypes || '')
        .split(/[|;]/)
        .map((item) => item.trim())
        .filter(Boolean)
      const unknownType = applicableInputTypes.find((type) => !availableTypes.has(type.toLowerCase()))
      if (unknownType) {
        result.failures.push({ rowNumber: row.rowNumber, message: `Unknown input type code "${unknownType}"` })
        continue
      }
      knownCodes.add(normalizedCode)

      try {
        await adminFormBuilderApi.createValidation({
          ...emptyValidation(),
          name: name.trim(),
          code: code.trim(),
          dataType: datatype.trim(),
          parameterSchema: JSON.stringify(parameterSchema),
          defaultMessage: defaultmessage,
          applicableInputTypes,
          status: rowStatus,
        })
        result.imported += 1
      } catch (error) {
        const message = rowError(error)
        const duplicate = /already exists|duplicate|conflict/i.test(message)
        if (!duplicate) knownCodes.delete(normalizedCode)
        result.failures.push({
          rowNumber: row.rowNumber,
          message: duplicate
            ? `Validation code "${code.trim()}" already exists on the server`
            : message,
        })
      }
    }

    if (result.imported) await queryClient.invalidateQueries({ queryKey: adminFormBuilderKeys.validations() })
    return result
  }

  return (
    <AdminModuleLayout section="validations">
      <AdminQueryBoundary queries={[validationsQuery, inputTypesQuery]}>
        <Card>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Validation rules</h2>
              <p className={styles.muted}>Reusable constraints available to configured fields.</p>
            </div>
            <div className={styles.headerActions}>
              <CsvCatalogTools
                demoFilename="validations-demo.csv"
                exportFilename="validations.csv"
                demoRows={validationDemoRows}
                exportRows={validationRows(validations)}
                onImport={importValidations}
              />
              <Button onClick={() => setEditing(emptyValidation())}>Add validation</Button>
            </div>
          </div>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Data type</th>
                  <th>Message</th>
                  <th>Input types</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {validations.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td><code>{item.code}</code></td>
                    <td>{item.dataType}</td>
                    <td>{item.defaultMessage}</td>
                    <td>{item.applicableInputTypes.join(', ') || 'Any'}</td>
                    <td><Status value={item.status} /></td>
                    <td>
                      <div className={styles.actions}>
                        <Button size="sm" variant="secondary" onClick={() => setEditing(item)}>Edit</Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => statusMutation.mutate({ item, status: item.status === 'active' ? 'inactive' : 'active' })}
                        >
                          {item.status === 'active' ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleteTarget(item)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {validations.length === 0 ? <EmptyState label="No validations configured" /> : null}
          </div>
        </Card>
        <Modal open={Boolean(editing)} title={editing?.id ? 'Edit validation' : 'Add validation'} onClose={() => setEditing(null)}>
          {editing ? (
            <ValidationEditor
              value={editing}
              inputTypes={inputTypes}
              onSave={async (item) => {
                await saveMutation.mutateAsync(item)
                setEditing(null)
              }}
            />
          ) : null}
        </Modal>
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete validation"
          message={deleteTarget ? `Permanently delete "${deleteTarget.name}"? This cannot be undone.` : undefined}
          destructive
          confirmLabel="Delete"
          loading={deleteMutation.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            if (!deleteTarget) return
            await deleteMutation.mutateAsync(deleteTarget.id)
            setDeleteTarget(null)
          }}
        />
      </AdminQueryBoundary>
    </AdminModuleLayout>
  )
}

function matchesInputType(selected: string[], inputType: { code: string; name: string }) {
  const wanted = new Set(selected.map((item) => item.trim().toLowerCase()))
  return wanted.has(inputType.code.trim().toLowerCase()) || wanted.has(inputType.name.trim().toLowerCase())
}

function ValidationEditor({ value, inputTypes, onSave }: { value: ValidationDefinition; inputTypes: Array<{ id: string; name: string; code: string; status: string }>; onSave: (value: ValidationDefinition) => Promise<unknown> }) {
  const [form, setForm] = useState(value)
  const toggleType = (inputType: { code: string; name: string }) => {
    const without = form.applicableInputTypes.filter((item) => {
      const normalized = item.trim().toLowerCase()
      return normalized !== inputType.code.trim().toLowerCase() && normalized !== inputType.name.trim().toLowerCase()
    })
    setForm({
      ...form,
      applicableInputTypes: matchesInputType(form.applicableInputTypes, inputType) ? without : [...without, inputType.code],
    })
  }
  return (
    <EditorForm
      onSubmit={(event) => {
        event.preventDefault()
        const name = form.name.trim()
        const code = form.code.trim().toLowerCase()
        if (!name || !code) {
          notificationService.error('Name and code are required')
          return
        }
        if (!validationCodes.includes(code)) {
          notificationService.error(`Validation code must be one of: ${validationCodes.join(', ')}`)
          return
        }
        if (!validationDataTypes.includes(form.dataType)) {
          notificationService.error(`Data type must be one of: ${validationDataTypes.join(', ')}`)
          return
        }
        const schemaText = form.parameterSchema.trim() || '{}'
        try {
          const parsed = JSON.parse(schemaText) as unknown
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            notificationService.error('Parameter schema must contain a JSON object')
            return
          }
        } catch {
          notificationService.error('Parameter schema must contain valid JSON')
          return
        }
        void onSave({ ...form, name, code, parameterSchema: schemaText })
      }}
    >
      <TextField label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} required />
      <TextField label="Code" value={form.code} onChange={(code) => setForm({ ...form, code })} required />
      <label>
        Data type
        <select value={form.dataType} onChange={(event) => setForm({ ...form, dataType: event.target.value })}>
          {validationDataTypes.map((dataType) => <option key={dataType} value={dataType}>{dataType}</option>)}
        </select>
      </label>
      <TextField label="Parameter schema (JSON)" value={form.parameterSchema} onChange={(parameterSchema) => setForm({ ...form, parameterSchema })} />
      <TextField label="Default message" value={form.defaultMessage} onChange={(defaultMessage) => setForm({ ...form, defaultMessage })} />
      <fieldset>
        <legend>Applicable input types</legend>
        <div className={styles.checkGrid}>
          {inputTypes.filter((item) => item.status === 'active').map((item) => (
            <label key={item.id} className={styles.checkbox}>
              <input type="checkbox" checked={matchesInputType(form.applicableInputTypes, item)} onChange={() => toggleType(item)} /> {item.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit">Save validation</Button>
    </EditorForm>
  )
}
