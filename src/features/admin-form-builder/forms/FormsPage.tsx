import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { Spinner } from '@/components/shared/Spinner'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Modal } from '@/components/shared/Modal'
import { PageHeader } from '@/components/shared/PageHeader'
import { notificationService } from '@/services/notificationService'
import { menuService } from '@/features/menus/services/menuService'
import { useMenusTreeQuery } from '@/features/menus/hooks'
import { menusKeys } from '@/features/menus/hooks/menusKeys'
import type { MenuTreeItem } from '@/features/menus/types'
// ***** Start Form Builder Testing *****
import { DynamicForm } from '@/forms/DynamicForm'
import { eventScriptRejection, formCssRejection } from '@/forms/formBehavior'
import { normalizeDynamicFormSchema } from '@/services/formService'
import { previewOptionKeys } from '@/services/dynamicFieldOptionsService'
// **** End Form Builder Testing ****
import { checkModuleExists, createModule, getLatestModuleCreationJob, mapFormJsonFields, ModuleBuildRestartingError } from '../api/createModuleApi'
import type { CreateModuleField, CreateModuleJob } from '../api/createModuleApi'
import type { FormDefinition, FormFieldDefinition, FormFieldOption, FormSeoConfiguration, InputTypeDefinition, JsEventDefinition, ValidationDefinition } from '../types'
import { buildFormJson, downloadFormJson, generateFormJsonId } from '../formSchema'
import { AdminModuleLayout } from '../shared/AdminModuleLayout'
import { useFormsQuery, useInputTypesQuery, useJsEventsQuery, useValidationsQuery } from '../hooks/useAdminFormBuilderQueries'
import { useDeleteFormMutation, useSaveFormMutation, useSetFormStatusMutation } from '../hooks/useAdminFormBuilderMutations'
import { AdminQueryBoundary } from '../shared/AdminQueryBoundary'
import { EditorForm, EmptyState, Status, TextField } from '../shared/AdminPrimitives'
import styles from '../shared/AdminFormBuilder.module.css'

const pendingFrontendNavigationKey = 'admin-form-builder:pending-frontend-module-navigation'
// ***** Start Form Builder Testing *****
const frontendNavigationDelayMs = 3000
const moduleBuildMessage = 'Please wait for 2 minutes while building the module and don\'t refresh the page.'

async function readServerStartTime() {
  try {
    const response = await fetch('/health', { cache: 'no-store' })
    if (!response.ok) return 0
    const body = await response.json() as { data?: { serverStartTime?: string } }
    const startedAt = Date.parse(body.data?.serverStartTime ?? '')
    return Number.isFinite(startedAt) ? startedAt : 0
  } catch {
    return 0
  }
}

async function waitForServerRestart(previousStartTime: number) {
  if (process.env.VITEST) return
  const deadline = Date.now() + 8 * 60 * 1000
  while (Date.now() < deadline) {
    const startedAt = await readServerStartTime()
    if (previousStartTime > 0 && startedAt > previousStartTime) return
    await new Promise((resolve) => window.setTimeout(resolve, 2000))
  }
  throw new Error('The module was built, but the server has not finished restarting. Wait a moment, then reload this page.')
}
// **** End Form Builder Testing ****

const ATTRIBUTE_ALIASES: Record<string, string[]> = {
  className: ['classname', 'class', 'class_name'],
  placeholder: ['placeholder'],
  defaultValue: ['defaultvalue', 'default', 'default_value'],
  options: ['options'],
  tableColumns: ['tablecolumns', 'table_columns', 'columns'],
}

function supportsAttribute(supported: string[] | undefined, attribute: string) {
  const aliases = new Set(ATTRIBUTE_ALIASES[attribute] ?? [attribute.toLowerCase()])
  return (supported ?? []).some((item) => aliases.has(item.replace(/[\s_-]/g, '').toLowerCase()) || aliases.has(item.toLowerCase()))
}

function validationParameterType(rule: ValidationDefinition): 'number' | 'string' | null {
  let schema: unknown
  try {
    schema = JSON.parse(rule.parameterSchema || '{}')
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return null

  const value = (schema as Record<string, unknown>).value
  const type = typeof value === 'string'
    ? value
    : value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>).type
      : undefined
  return type === 'number' || type === 'string' ? type : null
}

function supportedCatalog(inputTypes: InputTypeDefinition[]) {
  return Object.fromEntries(inputTypes.map((item) => [item.code, item.supportedAttributes]))
}

function displayFieldFor(form: FormDefinition) {
  const raw = form.fields.find((field) => field.fieldId.trim())?.fieldId || `${form.formName}_name`
  const snake = raw.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[\s-]+/g, '_').toLowerCase().replace(/[^a-z0-9_]/g, '')
  return /^[a-z]/.test(snake) ? snake : 'name'
}

function camelCaseModuleName(value: string) {
  const words = value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean)
  return words.map((word, index) => index === 0 ? word.toLowerCase() : `${word[0].toUpperCase()}${word.slice(1).toLowerCase()}`).join('')
}

type FrontendModuleArtifactStatus = {
  exists: boolean
  missing: string[]
  route: string
}

async function getFrontendModuleArtifactStatus(moduleName: string, moduleUrl?: string): Promise<FrontendModuleArtifactStatus> {
  const params = new URLSearchParams({ name: moduleName })
  if (moduleUrl) params.set('moduleUrl', moduleUrl)
  const response = await fetch(`/__dev/scaffold-module?${params.toString()}`)
  const payload = await response.json() as FrontendModuleArtifactStatus & { message?: string }
  if (!response.ok) throw new Error(payload.message || 'Unable to check frontend module status')
  return payload
}

const newForm = (): FormDefinition => ({ id: '', formId: '', formName: '', description: '', moduleUrl: '', customCss: '', seo: { enabled: false, title: '', description: '', keywords: '' }, version: 1, status: 'draft', fields: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
const newField = (type = 'text'): FormFieldDefinition => ({ id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, fieldId: '', label: '', className: 'form-control', placeholder: '', defaultValue: '', type, options: [], validations: [], events: [], showInList: true })

function readPendingFrontendNavigation() {
  const stored = sessionStorage.getItem(pendingFrontendNavigationKey)
  if (!stored) return null
  try {
    const parsed = JSON.parse(stored) as { moduleName?: unknown; moduleUrl?: unknown }
    if (typeof parsed.moduleName === 'string') {
      return {
        moduleName: parsed.moduleName,
        moduleUrl: typeof parsed.moduleUrl === 'string' ? parsed.moduleUrl : undefined,
      }
    }
  } catch {
    // Values written by earlier versions contain only the module name.
  }
  return { moduleName: stored, moduleUrl: undefined }
}

function flattenMenuOptions(items: MenuTreeItem[], depth = 0): Array<{ id: string; name: string }> {
  return items.flatMap((item) => [
    { id: String(item.id), name: `${'  '.repeat(depth)}${item.name}` },
    ...flattenMenuOptions(item.children ?? [], depth + 1),
  ])
}

export default function FormsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const formsQuery = useFormsQuery()
  const inputTypesQuery = useInputTypesQuery()
  const validationsQuery = useValidationsQuery()
  const jsEventsQuery = useJsEventsQuery()
  const formStatusMutation = useSetFormStatusMutation()
  const deleteMutation = useDeleteFormMutation()
  const saveMutation = useSaveFormMutation()
  const [editing, setEditing] = useState<FormDefinition | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<FormDefinition | null>(null)
  const [moduleTarget, setModuleTarget] = useState<FormDefinition | null>(null)
  // ***** Start Form Builder Testing *****
  const [moduleNamePreset, setModuleNamePreset] = useState<string | undefined>()
  // **** End Form Builder Testing ****
  const [frontendTarget, setFrontendTarget] = useState<{ form: FormDefinition; backendJob: CreateModuleJob } | null>(null)
  const [modulePending, setModulePending] = useState(false)
  const [moduleJobs, setModuleJobs] = useState<Record<string, { key: string; jobId: string; moduleName: string }>>({})
  const [frontendStatus, setFrontendStatus] = useState<Record<string, 'pending' | 'failed' | 'scaffolded'>>({})
  const [frontendPendingId, setFrontendPendingId] = useState<string | null>(null)
  const [pendingFrontendNavigation, setPendingFrontendNavigation] = useState<ReturnType<typeof readPendingFrontendNavigation>>(
    readPendingFrontendNavigation,
  )
  const frontendLocks = useRef(new Set<string>())

  const queueModuleCreation = async (
    form: FormDefinition,
    moduleName: string,
    fields: CreateModuleField[],
  ) => {
    // ***** Start Form Builder Testing *****
    const serverStartTime = await readServerStartTime()
    let createdJob: CreateModuleJob | null = null
    try {
      createdJob = await createModule({
        module_name: moduleName,
        form_id: form.id,
        fields,
        module_url: form.moduleUrl || undefined,
        moduleUrl: form.moduleUrl || undefined,
      })
    } catch (error) {
      if (!(error instanceof ModuleBuildRestartingError)) throw error
    }
    await waitForServerRestart(serverStartTime)
    const completedJob = createdJob?.status === 'completed'
      ? createdJob
      : await getLatestModuleCreationJob(form.id, moduleName)
    if (completedJob?.status !== 'completed') {
      throw new Error(completedJob?.error || 'The module build did not finish before the server restarted.')
    }
    // **** End Form Builder Testing ****
    setModuleJobs((current) => ({
      ...current,
      [form.id]: { key: `${form.id}:${moduleName}`, jobId: completedJob.job_id, moduleName },
    }))
    queryClient.setQueryData(['form-module-status', form.id], completedJob)
    setModuleTarget(null)
    setModuleNamePreset(undefined)
    notificationService.success('Backend module created, database migration applied, and server restarted.')
    await queryClient.invalidateQueries({ queryKey: ['form-module-status', form.id] })
  }
  useEffect(() => {
    const pendingNavigation = pendingFrontendNavigation ?? readPendingFrontendNavigation()
    if (!pendingNavigation) return

    let cancelled = false
    void (async () => {
      const deadline = Date.now() + 30_000
      let lastError: Error | null = null
      while (!cancelled && Date.now() < deadline) {
        try {
          const status = await getFrontendModuleArtifactStatus(pendingNavigation.moduleName, pendingNavigation.moduleUrl)
          if (status.exists) {
            await new Promise((resolve) => window.setTimeout(resolve, frontendNavigationDelayMs))
            if (cancelled) return
            sessionStorage.removeItem(pendingFrontendNavigationKey)
            setPendingFrontendNavigation(null)
            navigate(status.route)
            return
          }
        } catch (error) {
          lastError = error instanceof Error ? error : new Error('Unable to check frontend module status')
        }
        await new Promise((resolve) => window.setTimeout(resolve, 500))
      }
      if (!cancelled) {
        sessionStorage.removeItem(pendingFrontendNavigationKey)
        setPendingFrontendNavigation(null)
        notificationService.error(lastError?.message || 'Frontend module generation is incomplete; retry from the forms list')
      }
    })()
    return () => { cancelled = true }
  }, [navigate, pendingFrontendNavigation])
  const forms = formsQuery.data ?? []
  const validations = validationsQuery.data ?? []
  const jsEvents = (jsEventsQuery.data ?? []).filter((item) => item.status === 'active')
  const inputTypes = (inputTypesQuery.data ?? []).filter((item) => item.status === 'active')
  const content = editing
    ? <FormEditor initialForm={editing} inputTypes={inputTypes} validations={validations.filter((item) => item.status === 'active')} jsEvents={jsEvents} pending={saveMutation.isPending} onSave={(form, publish) => saveMutation.mutateAsync({ form, publish, supportedByType: supportedCatalog(inputTypes) })} onClose={() => setEditing(null)} />
    : (
      <>
        {/* ***** Start Form Builder Testing ***** */}
        <FormsList
          forms={forms}
          validations={validations}
          moduleJobs={moduleJobs}
          frontendStatus={frontendStatus}
          frontendPendingId={frontendPendingId}
          onAdd={() => setEditing(newForm())}
          onEdit={setEditing}
          onToggleActive={(formId, isActive) => formStatusMutation.mutate({ formId, status: isActive ? 'active' : 'inactive' })}
          onDelete={setDeleteTarget}
          onCreateModule={(form, moduleName) => { setModuleNamePreset(moduleName); setModuleTarget(form) }}
          onCreateFrontend={(form, backendJob) => setFrontendTarget({ form, backendJob })}
        />
        {/* **** End Form Builder Testing **** */}
        <FrontendModuleDialog
          key={frontendTarget?.form.id ?? 'frontend-module-closed'}
          form={frontendTarget?.form ?? null}
          pending={Boolean(frontendTarget && frontendPendingId === frontendTarget.form.id)}
          onClose={() => setFrontendTarget(null)}
          onSave={async (menuValues) => {
            if (!frontendTarget) return
            const { form, backendJob } = frontendTarget
            if (frontendLocks.current.has(form.id) || frontendStatus[form.id] === 'scaffolded') return
            const name = menuValues.name.trim()
            const requestedRoute = menuValues.route.trim()
            const sortOrder = Number(menuValues.sortOrder)
            // ***** Start Form Builder Testing *****
            if (requestedRoute !== form.moduleUrl?.trim()) {
              notificationService.error('Frontend page route must match the form Module URL')
              return
            }
            // **** End Form Builder Testing ****
            if (!name || !/^\/admin(?:\/[A-Za-z0-9_-]+)+\/?$/.test(requestedRoute)) {
              notificationService.error('Enter a menu name and a valid admin route')
              return
            }
            if (!Number.isInteger(sortOrder) || sortOrder < 1) {
              notificationService.error('Sort order must be a positive whole number')
              return
            }
            frontendLocks.current.add(form.id)
            setFrontendPendingId(form.id)
            setFrontendStatus((current) => ({ ...current, [form.id]: 'pending' }))
            let createdRoute: string | null = null

            try {
              const existingModule = await getFrontendModuleArtifactStatus(backendJob.module_name, requestedRoute)
              let route = requestedRoute
              let successMessage = 'Frontend module and menu created'
              if (!existingModule.exists) {
                const response = await fetch('/__dev/scaffold-module', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    name: backendJob.module_name,
                    displayName: name,
                    formId: form.formId,
                    moduleUrl: requestedRoute,
                    formPresentation: menuValues.formPresentation,
                    displayField: displayFieldFor(form),
                    seoTitle: form.seo?.enabled ? form.seo.title : undefined,
                    seoDescription: form.seo?.enabled ? form.seo.description : undefined,
                    seoKeywords: form.seo?.enabled ? form.seo.keywords : undefined,
                  }),
                })
                const payload = await response.json().catch(() => ({})) as { message?: string; route?: string }
                if (!response.ok) throw new Error(payload.message || 'Unable to scaffold frontend module')
                if (!payload.route) throw new Error('Frontend module was created, but the scaffold service did not return a route')
                // ***** Start Form Builder Testing *****
                if (payload.route !== requestedRoute) {
                  throw new Error('Generated frontend route does not match the form module URL')
                }
                route = requestedRoute
                // **** End Form Builder Testing ****
                successMessage = payload.message ? `${payload.message}; menu created` : successMessage
              }

              await menuService.create({
                name,
                route,
                parent_id: menuValues.parentId ? Number(menuValues.parentId) : null,
                sort_order: sortOrder,
                is_active: menuValues.isActive,
              })
              await Promise.all([
                queryClient.invalidateQueries({ queryKey: menusKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: menusKeys.treeLists() }),
              ])

              const pendingNavigation = { moduleName: backendJob.module_name, moduleUrl: route }
              sessionStorage.setItem(pendingFrontendNavigationKey, JSON.stringify(pendingNavigation))
              setFrontendStatus((current) => ({ ...current, [form.id]: 'scaffolded' }))
              queryClient.setQueryData(
                ['frontend-module-status', form.id, camelCaseModuleName(form.formName)],
                { exists: true, missing: [], route },
              )
              notificationService.success(successMessage)
              setFrontendTarget(null)
              createdRoute = route
            } catch (error) {
              sessionStorage.removeItem(pendingFrontendNavigationKey)
              setPendingFrontendNavigation(null)
              setFrontendStatus((current) => ({ ...current, [form.id]: 'failed' }))
              notificationService.error(error instanceof Error ? error.message : 'Unable to create frontend module and menu')
            } finally {
              frontendLocks.current.delete(form.id)
              setFrontendPendingId(null)
            }
            // ***** Start Form Builder Testing *****
            if (!createdRoute) return
            await new Promise((resolve) => window.setTimeout(resolve, frontendNavigationDelayMs))
            sessionStorage.removeItem(pendingFrontendNavigationKey)
            setPendingFrontendNavigation(null)
            navigate(createdRoute)
            // **** End Form Builder Testing ****
          }}
        />
        <CreateModuleDialog
          key={moduleTarget?.id ?? 'create-module-closed'}
          form={moduleTarget}
          initialModuleName={moduleNamePreset}
          pending={modulePending}
          onClose={() => { setModuleTarget(null); setModuleNamePreset(undefined) }}
          onSave={async (moduleName) => {
            if (!moduleTarget) return
            const normalizedName = camelCaseModuleName(moduleName)
            if (!normalizedName) {
              notificationService.error('Module name is required')
              return
            }
            const latestJob = queryClient.getQueryData<CreateModuleJob | null>(['form-module-status', moduleTarget.id])
            // ***** Start Form Builder Testing *****
            setModulePending(true)
            try {
              const fields = mapFormJsonFields(buildFormJson(moduleTarget, validations).fields)
              if (fields.length === 0) {
                notificationService.error('Add at least one named field before creating a module')
                return
              }
              // ***** Start Form Builder Testing *****
              if (latestJob?.status !== 'failed' && await checkModuleExists(normalizedName)) {
                notificationService.info('This module already exists on the server')
                setModuleTarget(null)
                setModuleNamePreset(undefined)
                await queryClient.invalidateQueries({ queryKey: ['form-module-exists', normalizedName] })
                return
              }
              // **** End Form Builder Testing ****
              await queueModuleCreation(moduleTarget, normalizedName, fields)
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Unable to create module'
              if (/already exists|duplicate|already created/i.test(message)) {
                notificationService.info('This module already exists on the server')
                setModuleTarget(null)
                setModuleNamePreset(undefined)
                await Promise.all([
                  queryClient.invalidateQueries({ queryKey: ['form-module-exists', normalizedName] }),
                  queryClient.invalidateQueries({ queryKey: ['form-module-status', moduleTarget.id] }),
                ])
              } else {
                notificationService.error(message)
              }
            } finally {
              setModulePending(false)
            }
            // **** End Form Builder Testing ****
          }}
        />
        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete form"
          message={deleteTarget ? `Permanently delete "${deleteTarget.formName || 'Untitled form'}"? This removes the form, its versions, and submissions.` : undefined}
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
      </>
    )

  return (
    <AdminQueryBoundary queries={[formsQuery, inputTypesQuery, validationsQuery, jsEventsQuery]}>
      {/* ***** Start Form Builder Testing ***** */}
      {modulePending ? (
        <div className={styles.buildOverlay} role="alertdialog" aria-label="Module build in progress">
          <Spinner />
          <strong>{moduleBuildMessage}</strong>
        </div>
      ) : null}
      {/* **** End Form Builder Testing **** */}
      {editing ? content : <AdminModuleLayout section="forms">{content}</AdminModuleLayout>}
    </AdminQueryBoundary>
  )
}

type ModuleJobReference = { key: string; jobId: string; moduleName: string }

function FormsList({ forms, validations, moduleJobs, frontendStatus, frontendPendingId, onAdd, onEdit, onToggleActive, onDelete, onCreateModule, onCreateFrontend }: {
  forms: FormDefinition[]
  validations: ValidationDefinition[]
  moduleJobs: Record<string, ModuleJobReference>
  frontendStatus: Record<string, 'pending' | 'failed' | 'scaffolded'>
  frontendPendingId: string | null
  onAdd: () => void
  onEdit: (form: FormDefinition) => void
  onToggleActive: (formId: string, isActive: boolean) => void
  onDelete: (form: FormDefinition) => void
  onCreateModule: (form: FormDefinition, moduleName?: string) => void
  onCreateFrontend: (form: FormDefinition, job: CreateModuleJob) => void
}) {
  return (
    <Card>
      <div className={styles.sectionHeader}>
        <div>
          <h2>Form definitions</h2>
          <p className={styles.muted}>Edit drafts in place; editing a published form creates a new version.</p>
        </div>
        <Button onClick={onAdd}>Create form</Button>
      </div>
      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th>Form</th>
              <th>Version</th>
              <th>Fields</th>
              <th>Status</th>
              <th>Last updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {forms.map((form) => (
              <tr key={form.id}>
                <td>
                  <strong>{form.formName || 'Untitled form'}</strong>
                  <small>{form.formId || 'No form id'}{form.description ? ` · ${form.description}` : ''}</small>
                </td>
                <td>v{form.version}</td>
                <td>{form.fields.length}</td>
                <td><Status value={form.status === 'published' && form.isActive === false ? 'inactive' : form.status} /></td>
                <td>{new Date(form.updatedAt).toLocaleDateString()}</td>
                <td>
                  <div className={styles.actions}>
                    <Button size="sm" variant="secondary" onClick={() => onEdit(form)}>Edit</Button>
                    {form.status !== 'draft' ? (
                      <Button size="sm" variant="secondary" onClick={() => onToggleActive(form.id, form.isActive === false)}>
                        {form.isActive === false ? 'Activate' : 'Deactivate'}
                      </Button>
                    ) : null}
                    {form.status === 'published' ? (
                      <Button size="sm" variant="secondary" onClick={() => downloadFormJson(form, validations)}>Download JSON</Button>
                    ) : null}
                    {form.status === 'published' && form.isActive !== false ? (
                      <>
                      {/* ***** Start Form Builder Testing ***** */}
                      <ModuleCreateAction
                        form={form}
                        job={moduleJobs[form.id]}
                        frontendStatus={frontendStatus[form.id]}
                        frontendPending={frontendPendingId === form.id}
                        onCreateBackend={(moduleName) => onCreateModule(form, moduleName)}
                        onCreateFrontend={(job) => void onCreateFrontend(form, job)}
                      />
                      {/* **** End Form Builder Testing **** */}
                      </>
                    ) : null}
                    <Button size="sm" variant="danger" onClick={() => onDelete(form)}>Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {forms.length === 0 ? <EmptyState label="No forms yet. Create the first configuration." /> : null}
      </div>
    </Card>
  )
}

function FormEditor({ initialForm, inputTypes, validations, jsEvents, pending = false, onSave, onClose }: { initialForm: FormDefinition; inputTypes: InputTypeDefinition[]; validations: ValidationDefinition[]; jsEvents: JsEventDefinition[]; pending?: boolean; onSave: (form: FormDefinition, publish: boolean) => Promise<unknown>; onClose: () => void }) {
  const activeInputTypes = inputTypes
  const activeValidations = validations
  const [form, setForm] = useState(initialForm)
  const seo: FormSeoConfiguration = form.seo ?? { enabled: false, title: '', description: '', keywords: '' }
  const formId = form.id ? form.formId : generateFormJsonId(form.formName)
  const [selectedId, setSelectedId] = useState<string | null>(initialForm.fields[0]?.id ?? null)
  const [preview, setPreview] = useState(false)
  const selectedField = form.fields.find((field) => field.id === selectedId)
  const updateField = (patch: Partial<FormFieldDefinition>) => {
    if (selectedField) setForm((current) => ({ ...current, fields: current.fields.map((field) => field.id === selectedId ? { ...field, ...patch } : field) }))
  }
  const addField = () => {
    const field = newField(activeInputTypes.find((type) => type.code === 'text')?.code ?? activeInputTypes[0]?.code ?? 'text')
    setForm((current) => ({ ...current, fields: [...current.fields, field] }))
    setSelectedId(field.id)
  }
  const removeField = () => {
    if (!selectedField) return
    setForm((current) => ({ ...current, fields: current.fields.filter((field) => field.id !== selectedField.id) }))
    setSelectedId(null)
  }
  const moveField = (direction: -1 | 1) => {
    if (!selectedField) return
    const index = form.fields.findIndex((field) => field.id === selectedField.id)
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= form.fields.length) return
    const nextFields = [...form.fields]
    ;[nextFields[index], nextFields[nextIndex]] = [nextFields[nextIndex], nextFields[index]]
    setForm((current) => ({ ...current, fields: nextFields }))
  }
  const handleSave = (publish: boolean) => {
    if (!form.formName.trim()) {
      notificationService.error('Form name is required')
      return
    }
    if (!form.moduleUrl?.trim()) {
      notificationService.error('Module URL is required')
      return
    }
    if (!/^\/admin(?:\/[A-Za-z0-9_-]+)+\/?$/.test(form.moduleUrl.trim())) {
      notificationService.error('Module URL must be an admin page route, such as /admin/test-forms')
      return
    }
    // ***** Start Form Builder Testing *****
    const incompleteField = form.fields.find((field) => !field.fieldId.trim() || !field.label.trim())
    if (incompleteField) {
      notificationService.error('Each field needs a Field ID and Label')
      return
    }
    const invalidFieldId = form.fields.find((field) => !/^[A-Za-z][A-Za-z0-9_-]*$/.test(field.fieldId.trim()))
    if (invalidFieldId) {
      notificationService.error(`Field ID "${invalidFieldId.fieldId}" must start with a letter and contain only letters, numbers, underscores, or hyphens`)
      return
    }
    const fieldIds = form.fields.map((field) => field.fieldId.trim().toLowerCase())
    if (new Set(fieldIds).size !== fieldIds.length) {
      notificationService.error('Field IDs must be unique')
      return
    }
    const invalidOptions = form.fields.find((field) => {
      const usesOptionsApi = Boolean(field.optionsApiUrl?.trim())
      const submitsOptions = ['select', 'radio', 'checkbox', 'multiselect', 'multi-select'].includes(field.type) && !usesOptionsApi
      return submitsOptions && field.options.some((option) => !option.label.trim() || !option.value.trim())
    })
    if (invalidOptions) {
      notificationService.error(`Complete every option label and value for ${invalidOptions.label || invalidOptions.fieldId}`)
      return
    }
    const invalidValidation = form.fields.find((field) =>
      field.validations.some((validation) => {
        const type = validation.type.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[-\s]/g, '_').toLowerCase()
        return ['minlength', 'maxlength', 'min', 'max'].includes(type)
          && (typeof validation.value !== 'number' || !Number.isFinite(validation.value))
      }),
    )
    if (invalidValidation) {
      notificationService.error(`Enter a valid numeric parameter for each selected validation on ${invalidValidation.label || invalidValidation.fieldId}`)
      return
    }
    // **** End Form Builder Testing ****
    const incompleteCascade = form.fields.find((field) =>
      (field.type === 'cascading-select' || field.type === 'cascading_select')
      && (!field.parentFieldId || !field.optionsApiUrl?.trim()),
    )
    if (incompleteCascade) {
      notificationService.error(`Configure a parent field and options API URL for ${incompleteCascade.label || incompleteCascade.fieldId || 'each cascading select'}`)
      return
    }
    const incompleteTable = form.fields.find((field) =>
      field.type === 'table' && !(field.tableColumns ?? []).some((column) => column.trim()),
    )
    if (incompleteTable) {
      notificationService.error(`Add at least one column for ${incompleteTable.label || incompleteTable.fieldId || 'each table field'}`)
      return
    }
    const cssError = formCssRejection(form.customCss ?? '')
    if (cssError) {
      notificationService.error(cssError)
      return
    }
    const unsafeEvent = form.fields.find((field) => (field.events ?? []).some((event) => eventScriptRejection(event.script)))
    if (unsafeEvent) {
      notificationService.error(`Rewrite the JavaScript for ${unsafeEvent.label || unsafeEvent.fieldId || 'a field'} without eval, Function, or document.write`)
      return
    }
    const formWithValidationMessages = {
      ...form,
      formId,
      seo,
      fields: form.fields.map((field) => ({
        ...field,
        validations: field.validations.map((validation) => ({
          ...validation,
          message: validation.message?.trim()
            || activeValidations.find((rule) => rule.code === validation.type)?.defaultMessage
            || '',
        })),
      })),
    }
    void onSave(formWithValidationMessages, publish).then(onClose).catch(() => undefined)
  }
  const serialized = JSON.stringify(buildFormJson({ ...form, formId, seo }, validations), null, 2)

  return (
    <div className={styles.page}>
      <PageHeader
        title={form.status === 'published' ? `Edit form: ${form.formName}` : 'Form builder'}
        description="Compose a form from the managed input and validation catalogs."
        actions={
          <div className={styles.actions}>
            <Button variant="secondary" onClick={onClose}>Back to forms</Button>
            <Button variant="secondary" onClick={() => setPreview((value) => !value)}>{preview ? 'Edit builder' : 'Preview form'}</Button>
            <Button variant="secondary" onClick={() => void navigator.clipboard?.writeText(serialized)}>Copy JSON</Button>
            {form.status === 'published' ? (
              <Button onClick={() => handleSave(false)} loading={pending}>Save changes</Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => handleSave(false)} loading={pending}>Save draft</Button>
                <Button onClick={() => handleSave(true)} loading={pending}>Publish</Button>
              </>
            )}
          </div>
        }
      />
      <div className={styles.builderMeta}>
        <TextField label="Form ID" value={formId} onChange={() => undefined} readOnly />
        <TextField label="Form name" value={form.formName} onChange={(formName) => setForm((current) => ({ ...current, formName }))} required readOnly={form.status === 'published'} />
        <TextField label="Description" value={form.description} onChange={(description) => setForm((current) => ({ ...current, description }))} />
        {/* ***** Start Form Builder Testing ***** */}
        <TextField label="Module URL" value={form.moduleUrl ?? ''} onChange={(moduleUrl) => setForm((current) => ({ ...current, moduleUrl }))} required />
        {/* **** End Form Builder Testing **** */}
      </div>
      <Card>
        <label><input type="checkbox" checked={seo.enabled} onChange={(event) => setForm((current) => ({ ...current, seo: { ...(current.seo ?? { title: '', description: '', keywords: '' }), enabled: event.target.checked } }))} /> Enable SEO metadata</label>
        {seo.enabled ? (
          <div className={styles.builderMeta}>
            <TextField label="SEO title" value={seo.title} onChange={(title) => setForm((current) => ({ ...current, seo: { ...seo, title } }))} />
            <TextField label="SEO description" value={seo.description} onChange={(description) => setForm((current) => ({ ...current, seo: { ...seo, description } }))} />
            <TextField label="SEO keywords" value={seo.keywords} onChange={(keywords) => setForm((current) => ({ ...current, seo: { ...seo, keywords } }))} />
          </div>
        ) : null}
      </Card>
      <Card>
        <h2>Custom CSS</h2>
        <p className={styles.muted}>Styles are saved with this form and applied only inside its wrapper, so they do not restyle the rest of the page.</p>
        <textarea
          className={styles.codeEditor}
          aria-label="Custom CSS"
          spellCheck={false}
          value={form.customCss ?? ''}
          placeholder={'.field { margin-bottom: 12px; }\ninput { border-color: #0f6f4a; }'}
          onChange={(event) => setForm((current) => ({ ...current, customCss: event.target.value }))}
        />
      </Card>
      {preview ? (
        <Preview form={form} validations={validations} />
      ) : (
        <div className={styles.builder}>
          <Card>
            <div className={styles.sectionHeader}>
              <h2>Fields <span className={styles.count}>{form.fields.length}</span></h2>
              <Button size="sm" onClick={addField}>Add field</Button>
            </div>
            {form.fields.map((field, index) => (
              <button
                type="button"
                key={field.id}
                className={[styles.fieldRow, field.id === selectedId ? styles.selected : ''].join(' ')}
                onClick={() => setSelectedId(field.id)}
              >
                <span>{index + 1}</span>
                <strong>{field.label || 'Untitled field'}</strong>
                <code>{field.type}</code>
                <small>{field.fieldId || 'no fieldId'}</small>
              </button>
            ))}
            {form.fields.length === 0 ? <EmptyState label="Add a field to begin" /> : null}
          </Card>
          <Card>
            {selectedField ? (
              <FieldEditor field={selectedField} fields={form.fields} types={activeInputTypes} rules={activeValidations} jsEvents={jsEvents} onChange={updateField} onRemove={removeField} onMove={moveField} />
            ) : (
              <EmptyState label="Select a field to configure it" />
            )}
          </Card>
        </div>
      )}
      <Card>
        <h2>Generated JSON</h2>
        <pre className={styles.json}>{serialized}</pre>
      </Card>
    </div>
  )
}

function FieldEditor({ field, fields, types, rules, jsEvents, onChange, onRemove, onMove }: { field: FormFieldDefinition; fields: FormFieldDefinition[]; types: InputTypeDefinition[]; rules: ValidationDefinition[]; jsEvents: JsEventDefinition[]; onChange: (patch: Partial<FormFieldDefinition>) => void; onRemove: () => void; onMove: (direction: -1 | 1) => void }) {
  const [keysMessage, setKeysMessage] = useState('')
  const [keysPending, setKeysPending] = useState(false)
  const selectedType = types.find((type) => type.code === field.type)
  const allows = (attribute: string) => supportsAttribute(selectedType?.supportedAttributes, attribute)
  const isCascadingSelect = field.type === 'cascading-select' || field.type === 'cascading_select'
  const isMultiSelect = field.type === 'multiselect' || field.type === 'multi-select'
  const isTable = field.type === 'table'
  const isNonListableControl = ['submit', 'reset', 'button', 'hidden'].includes(field.type)
  const hasDynamicOptionsSource = Boolean(field.optionsApiUrl?.trim())
  const hasStaticOptions = field.options.some((option) => option.label.trim() || option.value.trim())
  // ***** Start Form Builder Testing *****
  const showStaticOptions = ['select', 'radio', 'checkbox', 'multiselect', 'multi-select'].includes(field.type) && allows('options') && !hasDynamicOptionsSource
  // **** End Form Builder Testing ****
  const showDynamicOptions = isCascadingSelect || ((field.type === 'select' || isMultiSelect) && !hasStaticOptions)
  const toggleRule = (rule: ValidationDefinition) => {
    const selected = field.validations.some((item) => item.type === rule.code)
    const parameterType = validationParameterType(rule)
    const value = rule.code === 'required' ? true : parameterType === 'number' ? 0 : parameterType === 'string' ? '' : false
    onChange({
      validations: selected
        ? field.validations.filter((item) => item.type !== rule.code)
        : [...field.validations, { type: rule.code, value, message: rule.defaultMessage }],
    })
  }
  const changeType = (type: string) => {
    const next = types.find((item) => item.code === type)
    const isNextCascadingSelect = type === 'cascading-select' || type === 'cascading_select'
    const keepsOptionsApi = isNextCascadingSelect || type === 'select' || type === 'multiselect' || type === 'multi-select'
    onChange({
      type,
      className: supportsAttribute(next?.supportedAttributes, 'className') ? field.className : '',
      placeholder: supportsAttribute(next?.supportedAttributes, 'placeholder') ? field.placeholder : '',
      defaultValue: supportsAttribute(next?.supportedAttributes, 'defaultValue') ? field.defaultValue : '',
      options: supportsAttribute(next?.supportedAttributes, 'options') && !isNextCascadingSelect ? field.options : [],
      tableColumns: type === 'table' ? (field.tableColumns ?? []) : undefined,
      showInList: field.showInList,
      optionsApiUrl: keepsOptionsApi ? field.optionsApiUrl : undefined,
      optionsLabelKey: keepsOptionsApi ? field.optionsLabelKey : undefined,
      optionsValueKey: keepsOptionsApi ? field.optionsValueKey : undefined,
      parentFieldId: isNextCascadingSelect ? field.parentFieldId : undefined,
      validations: field.validations.filter((validation) => {
        const rule = rules.find((item) => item.code === validation.type)
        return !rule || rule.applicableInputTypes.length === 0 || rule.applicableInputTypes.includes(type)
      }),
      events: (field.events ?? []).filter((event) => {
        const definition = jsEvents.find((item) => item.code === event.code)
        return !definition || definition.applicableInputTypes.length === 0 || definition.applicableInputTypes.includes(type)
      }),
    })
  }
  const applicableEvents = jsEvents.filter((event) => event.applicableInputTypes.length === 0 || event.applicableInputTypes.includes(field.type))
  const toggleEvent = (eventDefinition: JsEventDefinition) => {
    const selected = (field.events ?? []).some((item) => item.code === eventDefinition.code)
    onChange({
      events: selected
        ? (field.events ?? []).filter((item) => item.code !== eventDefinition.code)
        : [...(field.events ?? []), { code: eventDefinition.code, script: '' }],
    })
  }
  return (
    <div className={styles.fieldEditor}>
      <div className={styles.sectionHeader}>
        <h2>Field configuration</h2>
        <div className={styles.actions}>
          <Button size="sm" variant="secondary" onClick={() => onMove(-1)}>Move up</Button>
          <Button size="sm" variant="secondary" onClick={() => onMove(1)}>Move down</Button>
          <Button size="sm" variant="danger" onClick={onRemove}>Delete</Button>
        </div>
      </div>
      <div className={styles.formGrid}>
        <TextField label="Field ID" value={field.fieldId} onChange={(fieldId) => onChange({ fieldId })} required />
        <TextField label="Label" value={field.label} onChange={(label) => onChange({ label })} required />
        <label>Input type<select value={field.type} onChange={(event) => changeType(event.target.value)}>{types.map((type) => <option key={type.id} value={type.code}>{type.name}</option>)}</select></label>
        {allows('className') ? <TextField label="CSS className" value={field.className} onChange={(className) => onChange({ className })} /> : null}
        {allows('placeholder') ? <TextField label="Placeholder" value={field.placeholder} onChange={(placeholder) => onChange({ placeholder })} /> : null}
        {allows('defaultValue') ? <TextField label="Default value" value={field.defaultValue} onChange={(defaultValue) => onChange({ defaultValue })} /> : null}
        {showDynamicOptions ? (
          <>
            <TextField
              label="Options API URL"
              value={field.optionsApiUrl ?? ''}
              onChange={(optionsApiUrl) => onChange({ optionsApiUrl })}
              required={isCascadingSelect || Boolean(field.optionsApiUrl?.trim())}
            />
            <small className={styles.muted}>
              Same-origin path for this API (e.g. <code>/states/active/list</code>), or a full <code>https://…</code> URL. Put <code>{'{parent}'}</code> in a cascading URL where the parent record’s stored value belongs, for example <code>https://example.com/common/state/{'{parent}'}</code>.
            </small>
            <TextField
              label="Display key"
              value={field.optionsLabelKey ?? ''}
              onChange={(optionsLabelKey) => onChange({ optionsLabelKey })}
            />
            <TextField
              label="Store key"
              value={field.optionsValueKey ?? ''}
              onChange={(optionsValueKey) => onChange({ optionsValueKey })}
            />
            <div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={keysPending}
                onClick={() => {
                  const url = field.optionsApiUrl?.trim() ?? ''
                  if (!url) return
                  if (/\{(?:parent|value|dependsOn)\}/.test(url) || /\{(?:parent|value|dependsOn)\}/.test(field.optionsApiCurl ?? '')) {
                    setKeysMessage('This URL inserts the parent field’s stored value at {parent}. Type the display and store keys, or remove {parent} and use a sample id to load keys.')
                    return
                  }
                  setKeysPending(true)
                  setKeysMessage('')
                  void previewOptionKeys({
                    url,
                    external: field.optionsApiExternal === true || /^https?:\/\//i.test(url),
                    apiCurl: field.optionsApiCurl,
                  }).then((keys) => {
                    setKeysMessage(keys.length ? `Keys on each record: ${keys.join(', ')}` : 'The API returned no records to inspect.')
                  }).catch((error: unknown) => {
                    setKeysMessage(error instanceof Error ? error.message : 'Unable to load API keys')
                  }).finally(() => setKeysPending(false))
                }}
              >
                Load keys from API
              </Button>
              <small className={styles.muted}>
                Display key is the text shown in the dropdown (for example country_name). Store key is the value written to the database (for example country_id).
              </small>
              {keysMessage ? <small role="status">{keysMessage}</small> : null}
            </div>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={field.optionsSearchable !== false}
                onChange={(event) => onChange({ optionsSearchable: event.target.checked })}
              />
              Enable typeahead search on options (starts after 2 characters)
            </label>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={field.optionsApiExternal === true}
                onChange={(event) => onChange({
                  optionsApiExternal: event.target.checked,
                  ...(event.target.checked ? {} : { optionsApiCurl: undefined }),
                })}
              />
              Third-party (external) API — use backend proxy for auth
            </label>
            {field.optionsApiExternal ? (
              <label>
                cURL request (URL, headers, tokens, body)
                <textarea
                  rows={8}
                  value={field.optionsApiCurl ?? ''}
                  placeholder={`curl -X GET 'https://api.example.com/tags' \\\n  -H 'Authorization: Bearer env:PARTNER_TOKEN'`}
                  onChange={(event) => onChange({ optionsApiCurl: event.target.value })}
                />
                <small className={styles.muted}>
                  Paste a full curl command (or a plain https URL). Use <code>env:VAR_NAME</code> in headers for secrets resolved on the server. When omitted, a full URL in Options API URL is proxied as a simple GET.
                </small>
              </label>
            ) : null}
          </>
        ) : null}
        {isCascadingSelect ? (
          <label>
            Parent field
            <select required value={field.parentFieldId ?? ''} onChange={(event) => onChange({ parentFieldId: event.target.value || undefined })}>
              <option value="">Select a parent field</option>
              {fields.filter((candidate) =>
                candidate.id !== field.id
                && (candidate.type === 'select' || candidate.type === 'cascading-select' || candidate.type === 'cascading_select'),
              ).map((candidate) => (
                <option key={candidate.id} value={candidate.fieldId}>
                  {candidate.label || candidate.fieldId}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className={styles.checkbox} title={isNonListableControl ? 'Submit, reset, button, and hidden fields never appear in listings.' : undefined}>
          <input
            type="checkbox"
            checked={field.showInList !== false}
            disabled={isNonListableControl}
            onChange={(event) => onChange({ showInList: event.target.checked })}
          />
          Show in listing
        </label>
      </div>
      {showStaticOptions || ((field.type === 'select' || isMultiSelect) && !hasDynamicOptionsSource && hasStaticOptions) ? (
        <SelectOptionsEditor options={field.options} onChange={(options) => onChange({ options })} />
      ) : null}
      {isTable && allows('tableColumns') ? (
        <TableColumnsEditor
          columns={field.tableColumns ?? []}
          onChange={(tableColumns) => onChange({ tableColumns })}
        />
      ) : null}
      <fieldset>
        <legend>Validations and parameters</legend>
        <div className={styles.ruleList}>
          {rules.filter((rule) => rule.applicableInputTypes.length === 0 || rule.applicableInputTypes.includes(field.type)).map((rule) => {
            const selected = field.validations.find((item) => item.type === rule.code)
            const parameterType = validationParameterType(rule)
            return (
              <div className={styles.ruleRow} key={rule.id}>
                <label className={styles.checkbox}><input type="checkbox" checked={Boolean(selected)} onChange={() => toggleRule(rule)} /> {rule.name}</label>
                {selected ? (
                  <div className={styles.ruleSettings}>
                    {parameterType ? (
                      <input
                        aria-label={`${rule.name} parameter`}
                        type={parameterType}
                        required
                        value={String(selected.value)}
                        onChange={(event) => {
                          const rawValue = event.target.value
                          const value = parameterType === 'number' && rawValue !== '' ? Number(rawValue) : rawValue
                          onChange({ validations: field.validations.map((item) => item.type === rule.code ? { ...item, value } : item) })
                        }}
                      />
                    ) : null}
                    <label>
                      Custom message ({rule.name})
                      <input
                        value={selected.message ?? rule.defaultMessage}
                        placeholder={rule.defaultMessage || 'Enter a custom validation message'}
                        onChange={(event) => onChange({
                          validations: field.validations.map((item) => item.type === rule.code ? { ...item, message: event.target.value } : item),
                        })}
                      />
                    </label>
                  </div>
                ) : null}
                <small>Default message: {rule.defaultMessage || 'No default message configured'}</small>
              </div>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend>JavaScript events</legend>
        <p className={styles.muted}>Select one or more events from the JavaScript Events catalog. Each script runs only when that event fires inside this form, and receives <code>event</code>, <code>field</code>, <code>form</code>, and <code>value</code>.</p>
        <div className={styles.ruleList}>
          {applicableEvents.map((eventDefinition) => {
            const selected = (field.events ?? []).find((item) => item.code === eventDefinition.code)
            return (
              <div className={styles.ruleRow} key={eventDefinition.id}>
                <label className={styles.checkbox}>
                  <input type="checkbox" checked={Boolean(selected)} onChange={() => toggleEvent(eventDefinition)} /> {eventDefinition.name} <code>{eventDefinition.code}</code>
                </label>
                {selected ? (
                  <label>
                    Script ({eventDefinition.name})
                    <textarea
                      className={styles.codeEditor}
                      aria-label={`${eventDefinition.name} script`}
                      spellCheck={false}
                      value={selected.script}
                      placeholder={'form.querySelector("[data-field-id=\'email\'] input")'}
                      onChange={(event) => onChange({
                        events: (field.events ?? []).map((item) => item.code === eventDefinition.code ? { ...item, script: event.target.value } : item),
                      })}
                    />
                  </label>
                ) : null}
                {eventDefinition.description ? <small>{eventDefinition.description}</small> : null}
              </div>
            )
          })}
        </div>
        {applicableEvents.length === 0 ? <EmptyState label="No active JavaScript events apply to this input type" /> : null}
      </fieldset>
    </div>
  )
}

// ***** Start Form Builder Testing *****
function CreateModuleDialog({ form, initialModuleName, pending, onClose, onSave }: { form: FormDefinition | null; initialModuleName?: string; pending: boolean; onClose: () => void; onSave: (moduleName: string) => Promise<void> }) {
  const [moduleName, setModuleName] = useState(initialModuleName ?? form?.formName ?? '')
// **** End Form Builder Testing ****
  return (
    <Modal open={Boolean(form)} title="Create module" onClose={onClose}>
      {form ? (
        <EditorForm
          onSubmit={(event) => {
            event.preventDefault()
            if (!moduleName.trim()) return
            void onSave(moduleName)
          }}
        >
          <p className={styles.muted}>{pending ? moduleBuildMessage : `Creates a backend module from the fields in “${form.formName}”.`}</p>
          <TextField label="Module name" value={moduleName} onChange={setModuleName} required />
          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>Cancel</Button>
            <Button type="submit" loading={pending}>Create Module</Button>
          </div>
        </EditorForm>
      ) : null}
    </Modal>
  )
}

type FrontendMenuValues = {
  name: string
  route: string
  formPresentation: 'modal' | 'page'
  parentId: string
  sortOrder: string
  isActive: boolean
}

function FrontendModuleDialog({ form, pending, onClose, onSave }: {
  form: FormDefinition | null
  pending: boolean
  onClose: () => void
  onSave: (values: FrontendMenuValues) => Promise<void>
}) {
  const { data: parentMenus = [], isLoading: isLoadingParents, isError: isParentMenusError } = useMenusTreeQuery({ active_only: true })
  const [values, setValues] = useState<FrontendMenuValues>({
    name: form?.formName ?? '',
    route: form?.moduleUrl ?? '',
    formPresentation: 'modal',
    parentId: '',
    sortOrder: '1',
    isActive: true,
  })
  const parentOptions = flattenMenuOptions(parentMenus)

  return (
    <Modal open={Boolean(form)} title="Create Frontend Module" onClose={onClose}>
      {form ? (
        <EditorForm
          onSubmit={(event) => {
            event.preventDefault()
            void onSave(values)
          }}
        >
          <TextField label="Name" value={values.name} onChange={(name) => setValues((current) => ({ ...current, name }))} required />
          {/* ***** Start Form Builder Testing ***** */}
          <TextField label="Route" value={values.route} onChange={(route) => setValues((current) => ({ ...current, route }))} required readOnly />
          {/* **** End Form Builder Testing **** */}
          <fieldset>
            <legend>Create and Edit experience</legend>
            <label>
              <input
                type="radio"
                name="formPresentation"
                value="modal"
                checked={values.formPresentation === 'modal'}
                onChange={() => setValues((current) => ({ ...current, formPresentation: 'modal' }))}
              />
              Open in popup
            </label>
            <label>
              <input
                type="radio"
                name="formPresentation"
                value="page"
                checked={values.formPresentation === 'page'}
                onChange={() => setValues((current) => ({ ...current, formPresentation: 'page' }))}
              />
              Open as separate pages
            </label>
            {values.formPresentation === 'page' ? (
              <small>Create: {values.route}/create · Edit: {values.route}/edit/:id</small>
            ) : null}
          </fieldset>
          <label>
            Parent menu
            <select
              value={values.parentId}
              onChange={(event) => setValues((current) => ({ ...current, parentId: event.target.value }))}
              disabled={isLoadingParents || isParentMenusError}
            >
              <option value="">{isLoadingParents ? 'Loading parent menus...' : 'No parent menu'}</option>
              {parentOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
          </label>
          {isParentMenusError ? <small role="alert">Unable to load parent menus. Close and reopen this dialog to retry.</small> : null}
          <TextField
            label="Sort Order"
            type="number"
            value={values.sortOrder}
            onChange={(sortOrder) => setValues((current) => ({ ...current, sortOrder }))}
            required
          />
          <label>
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) => setValues((current) => ({ ...current, isActive: event.target.checked }))}
            />
            Is Active
          </label>
          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>Cancel</Button>
            <Button type="submit" loading={pending}>Create Frontend Module</Button>
          </div>
        </EditorForm>
      ) : null}
    </Modal>
  )
}

function TableColumnsEditor({ columns, onChange }: { columns: string[]; onChange: (columns: string[]) => void }) {
  const updateColumn = (index: number, value: string) => {
    onChange(columns.map((column, itemIndex) => (itemIndex === index ? value : column)))
  }

  return (
    <fieldset>
      <legend>Table columns</legend>
      <div className={styles.optionList}>
        {columns.map((column, index) => (
          <div className={styles.optionRow} key={index}>
            <label>
              Column name
              <input
                value={column}
                placeholder={`Column ${index + 1}`}
                onChange={(event) => updateColumn(index, event.target.value)}
              />
            </label>
            <Button
              size="sm"
              variant="danger"
              aria-label={`Remove column ${index + 1}`}
              onClick={() => onChange(columns.filter((_, itemIndex) => itemIndex !== index))}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>
      <Button size="sm" variant="secondary" onClick={() => onChange([...columns, ''])}>
        Add more
      </Button>
    </fieldset>
  )
}

function SelectOptionsEditor({ options, onChange }: { options: FormFieldOption[]; onChange: (options: FormFieldOption[]) => void }) {
  const updateOption = (index: number, patch: Partial<FormFieldOption>) => {
    onChange(options.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)))
  }
  return (
    <fieldset>
      <legend>Select options</legend>
      <div className={styles.optionList}>
        {options.map((option, index) => (
          <div className={styles.optionRow} key={index}>
            <div className={styles.optionFields}>
              <label>
                Label
                <input
                  value={option.label}
                  placeholder={`Option ${index + 1}`}
                  onChange={(event) => updateOption(index, { label: event.target.value })}
                />
              </label>
              <label>
                Value
                <input
                  value={option.value}
                  placeholder={`value_${index + 1}`}
                  onChange={(event) => updateOption(index, { value: event.target.value })}
                />
              </label>
            </div>
            <Button
              size="sm"
              variant="danger"
              aria-label={`Remove option ${index + 1}`}
              onClick={() => onChange(options.filter((_, itemIndex) => itemIndex !== index))}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>
      <Button size="sm" variant="secondary" onClick={() => onChange([...options, { label: '', value: '' }])}>
        Add option
      </Button>
    </fieldset>
  )
}

// ***** Start Form Builder Testing *****
function Preview({ form, validations }: { form: FormDefinition; validations: ValidationDefinition[] }) {
  const schema = normalizeDynamicFormSchema(
    form.formId || generateFormJsonId(form.formName),
    buildFormJson(form, validations),
  )

  return (
    <Card>
      <h2>{schema.title || 'Untitled form'}</h2>
      <p>{form.description}</p>
      <DynamicForm schema={schema} />
    </Card>
  )
}
// **** End Form Builder Testing ****

function ModuleCreateAction({ form, job, frontendStatus, frontendPending, onCreateBackend, onCreateFrontend }: {
  form: FormDefinition
  job?: ModuleJobReference
  frontendStatus?: 'pending' | 'failed' | 'scaffolded'
  frontendPending: boolean
  onCreateBackend: (moduleName?: string) => void
  onCreateFrontend: (job: CreateModuleJob) => void
}) {
  const navigate = useNavigate()
  const moduleName = camelCaseModuleName(form.formName)
  const statusQuery = useQuery({
    queryKey: ['form-module-status', form.id],
    queryFn: () => getLatestModuleCreationJob(form.id, moduleName),
    enabled: Boolean(moduleName),
  })
  const serverJob = statusQuery.data ?? undefined
  const hasBackendJob = Boolean(serverJob || job)
  const backendStatus = serverJob?.status
  const existenceQuery = useQuery({
    queryKey: ['form-module-exists', moduleName],
    queryFn: () => checkModuleExists(moduleName),
    enabled: Boolean(moduleName) && statusQuery.isSuccess && !['queued', 'running'].includes(backendStatus ?? ''),
    refetchInterval: (query) => query.state.data === false ? 30_000 : false,
  })
  const artifactsExist = existenceQuery.data === true
  // ***** Start Form Builder Testing *****
  const backendReady = backendStatus === 'completed' || (!hasBackendJob && artifactsExist)
  // **** End Form Builder Testing ****
  const effectiveJob = serverJob ?? (backendReady ? {
    job_id: job?.jobId ?? `existing-${form.id}`,
    module_name: moduleName,
    form_id: form.id,
    status: 'completed' as const,
    created_at: '',
    updated_at: '',
    status_url: '',
    fields_list: [],
  } : undefined)
  const frontendQuery = useQuery({
    queryKey: ['frontend-module-status', form.id, moduleName],
    queryFn: () => getFrontendModuleArtifactStatus(moduleName, form.moduleUrl),
    enabled: backendReady && Boolean(effectiveJob),
  })
  const canCreateBackend = (!hasBackendJob || backendStatus === 'failed' || backendStatus === 'queued' || backendStatus === 'running') && !backendReady && !statusQuery.isError && statusQuery.isSuccess && !existenceQuery.isError && !existenceQuery.isLoading
  // ***** Start Form Builder Testing *****
  const isBackendBuilding = false
  // **** End Form Builder Testing ****
  const backendMessage = statusQuery.isError
    ? 'Unable to refresh backend module status'
    : isBackendBuilding
      ? moduleBuildMessage
      : backendReady
        ? (
          // ***** Start Form Builder Testing *****
          'Backend module created, database migration applied, and server restarted.'
          // **** End Form Builder Testing ****
        )
        : backendStatus === 'failed'
        ? serverJob?.error || 'Backend module creation failed'
        : existenceQuery.isError
            ? 'Unable to check backend module existence'
            : undefined

  return (
    <>
      {backendReady && effectiveJob ? (
        frontendQuery.isLoading
          ? <small role="status">Checking frontend module status</small>
          : (frontendQuery.data?.exists ?? frontendStatus === 'scaffolded')
          ? <>
            <small role="status">Frontend module created</small>
            {frontendQuery.data?.route ? (
              <Button
                size="sm"
                variant="secondary"
                aria-label={`Open ${form.formName} module`}
                title={`Open ${form.formName} module`}
                onClick={() => navigate(frontendQuery.data!.route)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 3h7v7" />
                  <path d="M10 14 21 3" />
                  <path d="M21 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h6" />
                </svg>
              </Button>
            ) : null}
          </>
          : <>
            {frontendQuery.isError ? (
              <>
                <small role="alert">Unable to check frontend module status</small>
                <Button size="sm" variant="secondary" onClick={() => void frontendQuery.refetch()} loading={frontendQuery.isFetching}>Refresh frontend status</Button>
              </>
            ) : null}
            <Button size="sm" variant="secondary" disabled={frontendPending} loading={frontendPending} onClick={() => onCreateFrontend(effectiveJob)}>
              {frontendPending ? 'Creating Frontend Module' : frontendStatus === 'failed' ? 'Retry Frontend Module' : 'Create Frontend Module'}
            </Button>
          </>
      ) : (backendStatus === 'failed' || backendStatus === 'queued' || backendStatus === 'running') && serverJob && !backendReady ? (
        <Button size="sm" variant="secondary" disabled={!canCreateBackend} onClick={() => onCreateBackend(serverJob.module_name)}>Retry Backend Module</Button>
      ) : !hasBackendJob ? (
        <Button size="sm" variant="secondary" disabled={!canCreateBackend} onClick={() => onCreateBackend()}>Create Module</Button>
      ) : null}
      {/* ***** Start Form Builder Testing ***** */}
      {backendMessage ? (
        <small
          className={isBackendBuilding ? styles.buildMessage : undefined}
          role={backendStatus === 'failed' || existenceQuery.isError || statusQuery.isError ? 'alert' : 'status'}
        >
          {isBackendBuilding ? <Spinner size="sm" /> : null}
          {backendMessage}
        </small>
      ) : null}
      {/* **** End Form Builder Testing **** */}
      {statusQuery.isError ? <Button size="sm" variant="secondary" onClick={() => void statusQuery.refetch()} loading={statusQuery.isFetching}>Refresh status</Button> : null}
      {existenceQuery.isError ? <Button size="sm" variant="secondary" onClick={() => void existenceQuery.refetch()} loading={existenceQuery.isFetching}>Retry check</Button> : null}
    </>
  )
}