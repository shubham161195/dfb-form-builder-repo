import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/shared/Button'
import { notificationService } from '@/services/notificationService'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Modal } from '@/components/shared/Modal'
import { adminFormBuilderApi } from '../api/adminFormBuilderApi'
import { adminFormBuilderKeys } from '../hooks/adminFormBuilderKeys'
import { useInputTypesQuery, useJsEventsQuery } from '../hooks/useAdminFormBuilderQueries'
import { useDeleteJsEventMutation, useSaveJsEventMutation, useSetJsEventStatusMutation } from '../hooks/useAdminFormBuilderMutations'
import type { JsEventDefinition } from '../types'
import { AdminModuleLayout } from '../shared/AdminModuleLayout'
import { EditorForm, EmptyState, Status, TextField } from '../shared/AdminPrimitives'
import { AdminQueryBoundary } from '../shared/AdminQueryBoundary'
import { CsvCatalogTools, type CsvImportResult } from '../shared/CsvCatalogTools'
import { parseCsvRecords } from '../shared/catalogCsv'
import styles from '../shared/AdminFormBuilder.module.css'

const eventCodePattern = /^on[A-Za-z][A-Za-z0-9]*$/
const emptyJsEvent = (): JsEventDefinition => ({
  id: '',
  name: '',
  code: '',
  description: '',
  applicableInputTypes: [],
  status: 'active',
  createdAt: '',
  updatedAt: '',
})
const jsEventHeaders = ['name', 'code', 'description', 'applicableInputTypes', 'status']
const jsEventDemoRows = [
  jsEventHeaders,
  ['Change', 'onChange', 'Runs while the field value changes', 'text|select', 'active'],
  ['Click', 'onClick', 'Runs when the field is clicked', '', 'active'],
]

function jsEventRows(items: JsEventDefinition[]) {
  return [
    jsEventHeaders,
    ...items.map((item) => [
      item.name,
      item.code,
      item.description,
      item.applicableInputTypes.join('|'),
      item.status,
    ]),
  ]
}

function rowError(error: unknown) {
  return error instanceof Error ? error.message : 'Request failed'
}

export default function JsEventsPage() {
  const queryClient = useQueryClient()
  const jsEventsQuery = useJsEventsQuery()
  const inputTypesQuery = useInputTypesQuery()
  const saveMutation = useSaveJsEventMutation()
  const statusMutation = useSetJsEventStatusMutation()
  const deleteMutation = useDeleteJsEventMutation()
  const jsEvents = jsEventsQuery.data ?? []
  const inputTypes = inputTypesQuery.data ?? []
  const [editing, setEditing] = useState<JsEventDefinition | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<JsEventDefinition | null>(null)

  async function importJsEvents(file: File): Promise<CsvImportResult> {
    const rows = parseCsvRecords(await file.text(), jsEventHeaders)
    const knownCodes = new Set(jsEvents.map((item) => item.code.trim()))
    const result: CsvImportResult = { imported: 0, failures: [] }
    const availableTypes = new Set(inputTypes.map((item) => item.code.toLowerCase()))

    for (const row of rows) {
      const { name, code, description, applicableinputtypes, status } = row.values
      if (!name || !code) {
        result.failures.push({ rowNumber: row.rowNumber, message: 'Name and code are required' })
        continue
      }
      const normalizedCode = code.trim()
      if (!eventCodePattern.test(normalizedCode)) {
        result.failures.push({ rowNumber: row.rowNumber, message: 'Code must be a React event name such as onChange, onClick, or onBlur' })
        continue
      }
      if (knownCodes.has(normalizedCode)) {
        result.failures.push({ rowNumber: row.rowNumber, message: `Duplicate JavaScript event code "${code.trim()}"` })
        continue
      }
      const rowStatus = (status || 'active').toLowerCase()
      if (rowStatus !== 'active' && rowStatus !== 'inactive') {
        result.failures.push({ rowNumber: row.rowNumber, message: 'Status must be active or inactive' })
        continue
      }
      const applicableInputTypes = (applicableinputtypes || '').split('|').map((item) => item.trim()).filter(Boolean)
      const unknownType = applicableInputTypes.find((item) => availableTypes.size > 0 && !availableTypes.has(item.toLowerCase()))
      if (unknownType) {
        result.failures.push({ rowNumber: row.rowNumber, message: `Unknown input type "${unknownType}"` })
        continue
      }
      knownCodes.add(normalizedCode)
      try {
        await adminFormBuilderApi.createJsEvent({
          ...emptyJsEvent(),
          name: name.trim(),
          code: normalizedCode,
          description,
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
          message: duplicate ? `JavaScript event code "${code.trim()}" already exists on the server` : message,
        })
      }
    }

    if (result.imported) await queryClient.invalidateQueries({ queryKey: adminFormBuilderKeys.jsEvents() })
    return result
  }

  return (
    <AdminModuleLayout section="js-events">
      <AdminQueryBoundary queries={[jsEventsQuery, inputTypesQuery]}>
        <Card>
          <div className={styles.sectionHeader}>
            <div>
              <h2>JavaScript events</h2>
              <p className={styles.muted}>Events administrators can attach to form fields. The list comes from this catalog, not a fixed set.</p>
            </div>
            <div className={styles.headerActions}>
              <CsvCatalogTools
                demoFilename="js-events-demo.csv"
                exportFilename="js-events.csv"
                demoRows={jsEventDemoRows}
                exportRows={jsEventRows(jsEvents)}
                onImport={importJsEvents}
              />
              <Button onClick={() => setEditing(emptyJsEvent())}>Add event</Button>
            </div>
          </div>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Input types</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jsEvents.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <small>{item.description}</small>
                    </td>
                    <td><code>{item.code}</code></td>
                    <td>{item.applicableInputTypes.length > 0 ? item.applicableInputTypes.join(', ') : 'All input types'}</td>
                    <td><Status value={item.status} /></td>
                    <td>{item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : ''}</td>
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
            {jsEvents.length === 0 ? <EmptyState label="No JavaScript events configured" /> : null}
          </div>
        </Card>
        <Modal open={Boolean(editing)} title={editing?.id ? 'Edit JavaScript event' : 'Add JavaScript event'} onClose={() => setEditing(null)}>
          {editing ? (
            <JsEventEditor
              value={editing}
              inputTypes={inputTypes}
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
          title="Delete JavaScript event"
          message={deleteTarget ? `Permanently delete "${deleteTarget.name}"? Fields that already saved this event keep their script until the form is saved again.` : undefined}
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

function JsEventEditor({ value, inputTypes, pending = false, onSave }: {
  value: JsEventDefinition
  inputTypes: Array<{ id: string; name: string; code: string; status: string }>
  pending?: boolean
  onSave: (value: JsEventDefinition) => Promise<unknown>
}) {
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
        const code = form.code.trim()
        if (!name || !code) {
          notificationService.error('Name and code are required')
          return
        }
        if (!eventCodePattern.test(code)) {
          notificationService.error('Code must be a React event name such as onChange, onClick, or onBlur')
          return
        }
        void onSave({ ...form, name, code })
      }}
    >
      <TextField label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} required />
      <TextField label="Code" value={form.code} onChange={(code) => setForm({ ...form, code })} required readOnly={Boolean(form.id)} />
      <p className={styles.muted}>Use the React event name, for example onChange, onClick, onBlur, or onFocus. onChange runs while the value is being edited.</p>
      <TextField label="Description" value={form.description} onChange={(description) => setForm({ ...form, description })} />
      <fieldset>
        <legend>Applicable input types</legend>
        <p className={styles.muted}>Leave every box unchecked to allow this event on all input types.</p>
        <div className={styles.checkGrid}>
          {inputTypes.filter((item) => item.status === 'active').map((item) => (
            <label key={item.id} className={styles.checkbox}>
              <input type="checkbox" checked={matchesInputType(form.applicableInputTypes, item)} onChange={() => toggleType(item)} /> {item.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" loading={pending}>Save event</Button>
    </EditorForm>
  )
}
