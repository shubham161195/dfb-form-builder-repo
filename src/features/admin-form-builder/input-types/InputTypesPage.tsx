import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/shared/Button'
import { notificationService } from '@/services/notificationService'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Modal } from '@/components/shared/Modal'
import { adminFormBuilderApi } from '../api/adminFormBuilderApi'
import { adminFormBuilderKeys } from '../hooks/adminFormBuilderKeys'
import { useInputTypesQuery } from '../hooks/useAdminFormBuilderQueries'
import { useDeleteInputTypeMutation, useSaveInputTypeMutation, useSetInputTypeStatusMutation } from '../hooks/useAdminFormBuilderMutations'
import type { InputTypeDefinition } from '../types'
import { AdminModuleLayout } from '../shared/AdminModuleLayout'
import { EditorForm, EmptyState, Status, TextField } from '../shared/AdminPrimitives'
import { AdminQueryBoundary } from '../shared/AdminQueryBoundary'
import { CsvCatalogTools, type CsvImportResult } from '../shared/CsvCatalogTools'
import { parseCsvRecords } from '../shared/catalogCsv'
import styles from '../shared/AdminFormBuilder.module.css'

const emptyInputType = (): InputTypeDefinition => ({ id: '', name: '', code: '', description: '', icon: '□', supportedAttributes: [], status: 'active', createdAt: '', updatedAt: '' })
const inputTypeHeaders = ['name', 'code', 'description', 'icon', 'supportedAttributes', 'status']
const inputTypeDemoRows = [
  inputTypeHeaders,
  ['Single-line text', 'text', 'Accepts a short text value', 'T', 'placeholder|className|defaultValue', 'active'],
]

function inputTypeRows(items: InputTypeDefinition[]) {
  return [
    inputTypeHeaders,
    ...items.map((item) => [
      item.name,
      item.code,
      item.description,
      item.icon,
      item.supportedAttributes.join('|'),
      item.status,
    ]),
  ]
}

function rowError(error: unknown) {
  return error instanceof Error ? error.message : 'Request failed'
}

export default function InputTypesPage() {
  const queryClient = useQueryClient()
  const inputTypesQuery = useInputTypesQuery()
  const saveMutation = useSaveInputTypeMutation()
  const statusMutation = useSetInputTypeStatusMutation()
  const deleteMutation = useDeleteInputTypeMutation()
  const inputTypes = inputTypesQuery.data ?? []
  const [editing, setEditing] = useState<InputTypeDefinition | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<InputTypeDefinition | null>(null)

  async function importInputTypes(file: File): Promise<CsvImportResult> {
    const rows = parseCsvRecords(await file.text(), inputTypeHeaders)
    const knownCodes = new Set(inputTypes.map((item) => item.code.trim().toLowerCase()))
    const result: CsvImportResult = { imported: 0, failures: [] }

    for (const row of rows) {
      const { name, code, description, icon, supportedattributes, status } = row.values
      if (!name || !code) {
        result.failures.push({ rowNumber: row.rowNumber, message: 'Name and code are required' })
        continue
      }
      const normalizedCode = code.trim().toLowerCase()
      if (knownCodes.has(normalizedCode)) {
        result.failures.push({ rowNumber: row.rowNumber, message: `Duplicate input type code "${code.trim()}"` })
        continue
      }
      const rowStatus = (status || 'active').toLowerCase()
      if (rowStatus !== 'active' && rowStatus !== 'inactive') {
        result.failures.push({ rowNumber: row.rowNumber, message: 'Status must be active or inactive' })
        continue
      }
      knownCodes.add(normalizedCode)

      try {
        await adminFormBuilderApi.createInputType({
          ...emptyInputType(),
          name: name.trim(),
          code: code.trim(),
          description,
          icon,
          supportedAttributes: (supportedattributes || '').split('|').map((item) => item.trim()).filter(Boolean),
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
            ? `Input type code "${code.trim()}" already exists on the server`
            : message,
        })
      }
    }

    if (result.imported) await queryClient.invalidateQueries({ queryKey: adminFormBuilderKeys.inputTypes() })
    return result
  }

  return (
    <AdminModuleLayout section="input-types">
      <AdminQueryBoundary queries={[inputTypesQuery]}>
        <Card>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Input types</h2>
              <p className={styles.muted}>Controls available to dynamic forms.</p>
            </div>
            <div className={styles.headerActions}>
              <CsvCatalogTools
                demoFilename="input-types-demo.csv"
                exportFilename="input-types.csv"
                demoRows={inputTypeDemoRows}
                exportRows={inputTypeRows(inputTypes)}
                onImport={importInputTypes}
              />
              <Button onClick={() => setEditing(emptyInputType())}>Add input type</Button>
            </div>
          </div>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Attributes</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inputTypes.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.icon} {item.name}</strong>
                      <small>{item.description}</small>
                    </td>
                    <td><code>{item.code}</code></td>
                    <td>{item.supportedAttributes.join(', ')}</td>
                    <td><Status value={item.status} /></td>
                    <td>{new Date(item.updatedAt).toLocaleDateString()}</td>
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
            {inputTypes.length === 0 ? <EmptyState label="No input types configured" /> : null}
          </div>
        </Card>
        <Modal open={Boolean(editing)} title={editing?.id ? 'Edit input type' : 'Add input type'} onClose={() => setEditing(null)}>
          {editing ? (
            <InputTypeEditor
              value={editing}
              pending={saveMutation.isPending}
              onSave={async (item) => {
                await saveMutation.mutateAsync(item)
                setEditing(null)
              }}
            />
          ) : null}
        </Modal>
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete input type"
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

function InputTypeEditor({ value, pending, onSave }: { value: InputTypeDefinition; pending: boolean; onSave: (value: InputTypeDefinition) => Promise<unknown> }) {
  const [form, setForm] = useState(value)
  const [attributesText, setAttributesText] = useState(value.supportedAttributes.join(', '))
  return (
    <EditorForm
      onSubmit={(event) => {
        event.preventDefault()
        const name = form.name.trim()
        const code = form.code.trim()
        if (!name || !code) {
          notificationService.error('Name and code are required')
          return
        }
        if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(code)) {
          notificationService.error('Code must start with a letter and contain only letters, numbers, underscores, or hyphens')
          return
        }
        void onSave({
          ...form,
          name,
          code,
          supportedAttributes: attributesText.split(',').map((item) => item.trim()).filter(Boolean),
        })
      }}
    >
      <TextField label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} required />
      <TextField label="Code" value={form.code} onChange={(code) => setForm({ ...form, code })} required />
      <TextField label="Description" value={form.description} onChange={(description) => setForm({ ...form, description })} />
      <TextField label="Icon" value={form.icon} onChange={(icon) => setForm({ ...form, icon })} />
      <TextField label="Supported attributes (comma separated)" value={attributesText} onChange={setAttributesText} />
      <label className={styles.checkbox}>
        <input type="checkbox" checked={form.status === 'active'} onChange={(event) => setForm({ ...form, status: event.target.checked ? 'active' : 'inactive' })} /> Active
      </label>
      <Button type="submit" loading={pending}>Save input type</Button>
    </EditorForm>
  )
}
