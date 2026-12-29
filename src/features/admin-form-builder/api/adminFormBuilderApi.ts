import { BaseService } from '@/services/baseService'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import type {
  AuditLog,
  FormDefinition,
  FormFieldDefinition,
  FormFieldEvent,
  FormFieldOption,
  FormFieldValidation,
  FormSeoConfiguration,
  InputTypeDefinition,
  JsEventDefinition,
  Submission,
  ValidationDefinition,
} from '../types'

type PageResult<T> = {
  items?: T[]
  data?: T[]
  pagination?: {
    total_records: number
    page: number | string
    per_page: number | string
    total_pages: number
  }
}

type BackendInputType = {
  id: string
  code: string
  label?: string
  name?: string
  description?: string
  icon?: string
  supportedAttributes?: string[]
  active?: boolean
  status?: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

type BackendValidation = {
  id: string
  code: string
  label?: string
  name?: string
  dataType: string
  configSchema?: Record<string, unknown>
  parameterSchema?: string
  message?: string
  defaultMessage?: string
  applicableInputTypes?: Array<string | { code?: string; id?: string; name?: string }>
  inputTypes?: Array<string | { code?: string; id?: string; name?: string }>
  active?: boolean
  status?: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

type BackendJsEvent = {
  id: string
  code: string
  label?: string
  name?: string
  description?: string
  applicableInputTypes?: Array<string | { code?: string; id?: string; name?: string }>
  inputTypes?: Array<string | { code?: string; id?: string; name?: string }>
  active?: boolean
  status?: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

type BackendFormField = {
  id?: string
  fieldId: string
  label: string
  className?: string
  placeholder?: string
  defaultValue?: string
  type: string
  options?: Array<string | { label: string; value: string | number }>
  tableColumns?: string[]
  showInList?: boolean
  validations?: Array<{ type: string; value?: string | number | boolean; message?: string; customMessage?: string }>
  events?: Array<{ code?: string; script?: string }>
  required?: boolean
  parentFieldId?: string
  optionsApiUrl?: string
  optionsSearchable?: boolean
  optionsLabelKey?: string
  optionsValueKey?: string
  optionsApiExternal?: boolean
  optionsApiCurl?: string
  moduleUrl?: string
}

type BackendForm = {
  id: string
  formId?: string
  name: string
  description?: string
  seo?: FormSeoConfiguration
  version: number
  status: 'draft' | 'published' | 'inactive'
  moduleUrl?: string
  customCss?: string
  fields?: BackendFormField[]
  createdAt: string
  updatedAt: string
  publishedAt?: string | null
}

type BackendSubmission = {
  id: string
  formId: string
  formName?: string
  formVersion?: number
  data?: Record<string, unknown>
  values?: Record<string, unknown>
  submittedBy?: string | null
  submittedAt: string
  status?: 'received' | 'processed'
}

type BackendAuditLog = {
  id?: string
  action: string
  entityType?: string
  entity?: string
  entityId: string
  userId?: string | null
  actor?: string
  createdAt?: string
  timestamp?: string
  oldValue?: unknown
  newValue?: unknown
  details?: string
}

function unwrapItems<T>(payload: T[] | PageResult<T> | null | undefined): T[] {
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload.items)) return payload.items
  if (Array.isArray(payload.data)) return payload.data
  return []
}

function mapInputType(raw: BackendInputType): InputTypeDefinition {
  return {
    id: raw.id,
    name: raw.label ?? raw.name ?? raw.code,
    code: raw.code,
    description: raw.description ?? '',
    icon: raw.icon ?? '',
    supportedAttributes: raw.supportedAttributes ?? [],
    status: raw.active === false || raw.status === 'inactive' ? 'inactive' : 'active',
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

function toInputTypeBody(input: InputTypeDefinition) {
  return {
    code: input.code,
    label: input.name,
    description: input.description,
    icon: input.icon,
    supportedAttributes: input.supportedAttributes,
    active: input.status !== 'inactive',
  }
}

function readInputTypeCode(item: string | { code?: string; id?: string; name?: string }): string {
  if (typeof item === 'string') return item
  return item.code ?? item.id ?? item.name ?? ''
}

function mapValidation(raw: BackendValidation): ValidationDefinition {
  const applicable = raw.applicableInputTypes ?? raw.inputTypes ?? []
  return {
    id: raw.id,
    name: raw.label ?? raw.name ?? raw.code,
    code: raw.code,
    dataType: raw.dataType,
    parameterSchema:
      raw.parameterSchema ??
      (raw.configSchema ? JSON.stringify(raw.configSchema) : '{}'),
    defaultMessage: raw.message ?? raw.defaultMessage ?? '',
    applicableInputTypes: applicable.map(readInputTypeCode).filter(Boolean),
    status: raw.active === false || raw.status === 'inactive' ? 'inactive' : 'active',
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

function toValidationBody(input: ValidationDefinition) {
  let configSchema: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(input.parameterSchema || '{}') as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      configSchema = parsed as Record<string, unknown>
    }
  } catch {
    configSchema = {}
  }
  return {
    code: input.code,
    label: input.name,
    dataType: input.dataType,
    configSchema,
    message: input.defaultMessage,
    applicableInputTypes: input.applicableInputTypes,
    active: input.status !== 'inactive',
  }
}

function normalizeFieldOption(option: string | { label: string; value: string | number }): FormFieldOption {
  if (typeof option === 'string') return { label: option, value: option }
  return { label: option.label, value: String(option.value) }
}

function mapJsEvent(raw: BackendJsEvent): JsEventDefinition {
  const applicable = raw.applicableInputTypes ?? raw.inputTypes ?? []
  return {
    id: raw.id,
    name: raw.label ?? raw.name ?? raw.code,
    code: raw.code,
    description: raw.description ?? '',
    applicableInputTypes: applicable.map(readInputTypeCode).filter(Boolean),
    status: raw.active === false || raw.status === 'inactive' ? 'inactive' : 'active',
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

function toJsEventBody(input: JsEventDefinition) {
  return {
    code: input.code,
    label: input.name,
    description: input.description,
    applicableInputTypes: input.applicableInputTypes,
    active: input.status !== 'inactive',
  }
}

function mapFieldEvents(events: BackendFormField['events']): FormFieldEvent[] | undefined {
  if (!Array.isArray(events)) return undefined
  const mapped = events.flatMap((event) => {
    const code = text(event.code).trim()
    if (!/^on[A-Za-z][A-Za-z0-9]*$/.test(code)) return []
    return [{ code, script: text(event.script) }]
  })
  return mapped.length > 0 ? mapped : undefined
}

function mapFormField(raw: BackendFormField): FormFieldDefinition {
  return {
    id: raw.id ?? raw.fieldId,
    fieldId: raw.fieldId,
    label: raw.label,
    className: raw.className ?? 'form-control',
    placeholder: raw.placeholder ?? '',
    defaultValue: raw.defaultValue ?? '',
    type: raw.type,
    options: (raw.options ?? []).map(normalizeFieldOption),
    tableColumns: Array.isArray(raw.tableColumns)
      ? raw.tableColumns.map((column) => String(column).trim()).filter(Boolean)
      : undefined,
    showInList: raw.showInList === false ? false : true,
    events: mapFieldEvents(raw.events),
    parentFieldId: raw.parentFieldId,
    optionsApiUrl: raw.optionsApiUrl,
    optionsSearchable: raw.optionsSearchable !== false,
    optionsLabelKey: typeof raw.optionsLabelKey === 'string' ? raw.optionsLabelKey : undefined,
    optionsValueKey: typeof raw.optionsValueKey === 'string' ? raw.optionsValueKey : undefined,
    optionsApiExternal: raw.optionsApiExternal === true,
    optionsApiCurl: typeof raw.optionsApiCurl === 'string' ? raw.optionsApiCurl : undefined,
    validations: (raw.validations ?? []).map((rule) => ({
      type: rule.type,
      value: rule.value ?? true,
      message: rule.customMessage ?? rule.message,
    })),
  }
}

function mapForm(raw: BackendForm): FormDefinition {
  const isInactive = raw.status === 'inactive'
  return {
    id: raw.id,
    formId: raw.formId ?? raw.id,
    formName: raw.name,
    description: raw.description ?? '',
    seo: raw.seo ?? { enabled: false, title: '', description: '', keywords: '' },
    version: raw.version,
    status: isInactive ? 'published' : raw.status as FormDefinition['status'],
    isActive: !isInactive,
    moduleUrl: raw.moduleUrl,
    customCss: raw.customCss ?? '',
    fields: (raw.fields ?? []).map(mapFormField),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    publishedAt: raw.publishedAt ?? undefined,
  }
}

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

function text(value: unknown) {
  return typeof value === 'string' ? value : value == null ? '' : String(value)
}

function normalizeValidationValue(rule: FormFieldValidation) {
  if (!['min', 'max', 'minlength', 'maxlength'].includes(rule.type)) return rule.value
  const value = Number(rule.value)
  if (!Number.isFinite(value)) {
    throw new Error(`Validation "${rule.type}" requires a numeric parameter`)
  }
  return value
}

function toFormBody(input: FormDefinition, supportedByType: Record<string, string[]> = {}) {
  const seo = input.seo
  return {
    formId: text(input.formId).trim(),
    name: text(input.formName).trim(),
    description: text(input.description).trim(),
    seo: {
      enabled: Boolean(seo?.enabled),
      title: text(seo?.title).trim(),
      description: text(seo?.description).trim(),
      keywords: text(seo?.keywords).trim(),
    },
    moduleUrl: text(input.moduleUrl).trim() || undefined,
    customCss: text(input.customCss),
    fields: input.fields.map((field) => {
      const supported = supportedByType[field.type]
      const validations = Array.isArray(field.validations) ? field.validations : []
      const options = Array.isArray(field.options) ? field.options : []
      const className = text(field.className).trim()
      const placeholder = text(field.placeholder).trim()
      const defaultValue = text(field.defaultValue).trim()
      const body: Record<string, unknown> = {
        fieldId: text(field.fieldId || field.id).trim(),
        type: field.type,
        label: text(field.label).trim(),
        required: validations.some((rule) => rule.type === 'required'),
        validations: validations.map((rule) => ({
          type: rule.type,
          value: normalizeValidationValue(rule),
          message: rule.message,
          customMessage: rule.message,
        })),
      }
      const isCascadingSelect = field.type === 'cascading-select' || field.type === 'cascading_select'
      if (isCascadingSelect && field.parentFieldId) body.parentFieldId = field.parentFieldId
      const isMultiSelect = field.type === 'multiselect' || field.type === 'multi-select'
      if ((isCascadingSelect || field.type === 'select' || isMultiSelect) && text(field.optionsApiUrl).trim()) {
        body.optionsApiUrl = text(field.optionsApiUrl).trim()
        if (field.optionsSearchable === false) body.optionsSearchable = false
        const labelKey = text(field.optionsLabelKey).trim()
        const valueKey = text(field.optionsValueKey).trim()
        if (labelKey) body.optionsLabelKey = labelKey
        if (valueKey) body.optionsValueKey = valueKey
        if (field.optionsApiExternal === true) body.optionsApiExternal = true
        const apiCurl = text(field.optionsApiCurl).trim()
        if (apiCurl) body.optionsApiCurl = apiCurl
      }
      if (supportsAttribute(supported, 'className') && className) body.className = className
      if (supportsAttribute(supported, 'placeholder') && placeholder) body.placeholder = placeholder
      if (supportsAttribute(supported, 'defaultValue') && defaultValue) body.defaultValue = defaultValue
      if (supportsAttribute(supported, 'options') && options.length > 0) body.options = options
      const tableColumns = (field.tableColumns ?? []).map((column) => text(column).trim()).filter(Boolean)
      if (field.type === 'table' && supportsAttribute(supported, 'tableColumns') && tableColumns.length > 0) {
        body.tableColumns = tableColumns
      }
      if (field.showInList === false) {
        body.showInList = false
      }
      const events = (field.events ?? [])
        .map((event) => ({ code: text(event.code).trim(), script: text(event.script) }))
        .filter((event) => /^on[A-Za-z][A-Za-z0-9]*$/.test(event.code))
      if (events.length > 0) body.events = events
      return body
    }),
  }
}

function mapSubmission(raw: BackendSubmission): Submission {
  return {
    id: raw.id,
    formId: raw.formId,
    formName: raw.formName ?? raw.formId,
    submittedAt: raw.submittedAt,
    submittedBy: raw.submittedBy ?? 'anonymous',
    status: raw.status ?? 'received',
    values: raw.values ?? raw.data ?? {},
  }
}

function mapAuditLog(raw: BackendAuditLog): AuditLog {
  const details =
    raw.details ??
    (raw.newValue !== undefined
      ? JSON.stringify({ oldValue: raw.oldValue, newValue: raw.newValue })
      : '')
  return {
    id: raw.id ?? `${raw.entityId}-${raw.createdAt ?? raw.timestamp ?? ''}`,
    action: raw.action,
    entity: raw.entity ?? raw.entityType ?? 'unknown',
    entityId: raw.entityId,
    actor: raw.actor ?? raw.userId ?? 'system',
    timestamp: raw.timestamp ?? raw.createdAt ?? new Date().toISOString(),
    details,
  }
}

class AdminFormBuilderApi extends BaseService {
  async listInputTypes() {
    const payload = await this.get<BackendInputType[] | PageResult<BackendInputType>>(
      API_ENDPOINTS.formBuilderInputTypes,
      { params: { page: 1, per_page: 100, sort: 'updatedAt', order: 'desc' } },
    )
    return unwrapItems(payload).map(mapInputType)
  }

  createInputType(input: InputTypeDefinition) {
    return this.post<BackendInputType>(API_ENDPOINTS.formBuilderInputTypes, toInputTypeBody(input)).then(
      mapInputType,
    )
  }

  updateInputType(input: InputTypeDefinition) {
    return this.put<BackendInputType>(
      API_ENDPOINTS.formBuilderInputType(input.id),
      toInputTypeBody(input),
    ).then(mapInputType)
  }

  setInputTypeStatus(input: InputTypeDefinition, status: 'active' | 'inactive') {
    return this.patch<BackendInputType>(API_ENDPOINTS.formBuilderInputTypeStatus(input.id), {
      status,
    }).then(mapInputType)
  }

  deleteInputType(id: string) {
    return this.delete(API_ENDPOINTS.formBuilderInputType(id))
  }

  async listValidations() {
    const payload = await this.get<BackendValidation[] | PageResult<BackendValidation>>(
      API_ENDPOINTS.formBuilderValidations,
      { params: { page: 1, per_page: 100, sort: 'updatedAt', order: 'desc' } },
    )
    return unwrapItems(payload).map(mapValidation)
  }

  createValidation(input: ValidationDefinition) {
    return this.post<BackendValidation>(
      API_ENDPOINTS.formBuilderValidations,
      toValidationBody(input),
    ).then(mapValidation)
  }

  updateValidation(input: ValidationDefinition) {
    return this.put<BackendValidation>(
      API_ENDPOINTS.formBuilderValidation(input.id),
      toValidationBody(input),
    ).then(mapValidation)
  }

  setValidationStatus(input: ValidationDefinition, status: 'active' | 'inactive') {
    return this.patch<BackendValidation>(API_ENDPOINTS.formBuilderValidationStatus(input.id), {
      status,
    }).then(mapValidation)
  }

  deleteValidation(id: string) {
    return this.delete(API_ENDPOINTS.formBuilderValidation(id))
  }

  async listJsEvents() {
    const payload = await this.get<BackendJsEvent[] | PageResult<BackendJsEvent>>(
      API_ENDPOINTS.formBuilderJsEvents,
      { params: { page: 1, per_page: 100, sort: 'updatedAt', order: 'desc' } },
    )
    return unwrapItems(payload).map(mapJsEvent)
  }

  createJsEvent(input: JsEventDefinition) {
    return this.post<BackendJsEvent>(API_ENDPOINTS.formBuilderJsEvents, toJsEventBody(input)).then(mapJsEvent)
  }

  updateJsEvent(input: JsEventDefinition) {
    return this.put<BackendJsEvent>(API_ENDPOINTS.formBuilderJsEvent(input.id), toJsEventBody(input)).then(mapJsEvent)
  }

  setJsEventStatus(input: JsEventDefinition, status: 'active' | 'inactive') {
    return this.patch<BackendJsEvent>(API_ENDPOINTS.formBuilderJsEventStatus(input.id), { status }).then(mapJsEvent)
  }

  deleteJsEvent(id: string) {
    return this.delete(API_ENDPOINTS.formBuilderJsEvent(id))
  }

  async listForms() {
    const payload = await this.get<BackendForm[] | PageResult<BackendForm>>(
      API_ENDPOINTS.formBuilderForms,
      { params: { page: 1, per_page: 100, sort: 'updatedAt', order: 'desc' } },
    )
    return unwrapItems(payload).map(mapForm)
  }

  async createForm(input: FormDefinition, supportedByType: Record<string, string[]> = {}) {
    const created = mapForm(
      await this.post<BackendForm>(API_ENDPOINTS.formBuilderForms, toFormBody(input, supportedByType)),
    )
    if (input.status === 'published') {
      return this.post<BackendForm>(API_ENDPOINTS.formBuilderFormPublish(created.id)).then(mapForm)
    }
    return created
  }

  async updateForm(
    input: FormDefinition,
    supportedByType: Record<string, string[]> = {},
    publishDraft = false,
  ) {
    // Published and deactivated forms are saved in place. The API publishes the next
    // version itself, including when the current record is inactive.
    const updated = mapForm(
      await this.put<BackendForm>(API_ENDPOINTS.formBuilderForm(input.id), toFormBody(input, supportedByType)),
    )

    if (input.status === 'published') {
      return input.isActive === false && updated.isActive !== false
        ? this.setFormStatus(updated.id, 'inactive')
        : updated
    }

    if (publishDraft) {
      const published = await this.post<BackendForm>(API_ENDPOINTS.formBuilderFormPublish(updated.id)).then(mapForm)
      return input.isActive === false ? this.setFormStatus(published.id, 'inactive') : published
    }
    return updated
  }

  setFormStatus(formId: string, status: 'active' | 'inactive') {
    return this.patch<BackendForm>(API_ENDPOINTS.formBuilderFormStatus(formId), { status }).then(mapForm)
  }

  deleteForm(formId: string) {
    return this.delete(API_ENDPOINTS.formBuilderForm(formId))
  }

  async listSubmissions() {
    const payload = await this.get<BackendSubmission[] | PageResult<BackendSubmission>>(
      API_ENDPOINTS.formBuilderSubmissions,
      { params: { page: 1, per_page: 100, sort: 'submittedAt', order: 'desc' } },
    )
    return unwrapItems(payload).map(mapSubmission)
  }

  async listAuditLogs() {
    const payload = await this.get<BackendAuditLog[] | PageResult<BackendAuditLog>>(
      API_ENDPOINTS.formBuilderAuditLogs,
      { params: { page: 1, per_page: 100, sort: 'createdAt', order: 'desc' } },
    )
    return unwrapItems(payload).map(mapAuditLog)
  }
}

export const adminFormBuilderApi = new AdminFormBuilderApi()
