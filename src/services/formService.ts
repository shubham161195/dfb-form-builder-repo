import { BaseService } from '@/services/baseService'
import { fetchFormSchema as mockFetchFormSchema } from '@/mocks/dynamicFormsApi'
import { VALIDATION_REGISTRY } from '@/forms/validationRegistry'
import {
  canonicalFieldType,
  FILE_UPLOAD_ACCEPT,
  FORM_UPLOADS_URL,
  IMAGE_LIBRARY_URL,
  IMAGE_UPLOAD_ACCEPT,
} from '@/forms/uploadFieldKinds'
import { normalizeTableColumns } from '@/forms/tableFieldUtils'
import type {
  DynamicFieldConfig,
  DynamicFieldType,
  DynamicFormSchema,
  // ***** Start Form Builder Testing *****
  DynamicOptionsAuth,
  DynamicOptionsSource,
  // **** End Form Builder Testing ****
  DynamicValidationConfig,
} from '@/forms/dynamicFormTypes'

// Demo/POC form ids with no real backend definition — everything else (every production
// module's own "<module>-form" id: branch-form, state-form, district-form, city-form, ...) goes
// through the real /forms endpoint below. Same allowlist-of-fakes pattern as
// dynamicFieldOptionsService.ts's MOCK_ONLY_URLS. Add a formId here only when there's genuinely
// no backend definition for it yet.
const MOCK_ONLY_FORM_IDS = new Set(['user-form', 'product-form', 'feedback-form', 'supplier-form', 'event-booking-form', 'sku-form', 'shift-master-form','menu-card-form', 'material-form', 'waste-master-form', 'asset-type-form', 'asset-form','material-request-branch-form','inventory-form'])

const DYNAMIC_FIELD_TYPES = new Set<string>([
  'text',
  'number',
  'time',
  'date',
  'datetime-local',
  'email',
  'select',
  'cascading_select',
  'password',
  'month',
  'search',
  'tel',
  'url',
  'week',
  'button',
  'image',
  'reset',
  'submit',
  'field-array',
  'textarea',
  'radio',
  'checkbox',
  'multi-select',
  'multi-image',
  'multi-file',
  'range',
  'color',
  'switch',
  'stepper',
  'file',
  'rating',
  'sku-menu-card',
  'table',
  'hidden',
])

const validationStringKeys = [
  'pattern',
  'patternKey',
  'messageKey',
  'customErrorMessage',
  'type',
] as const satisfies readonly (keyof DynamicValidationConfig)[]

const validationNumberKeys = [
  'minLength',
  'maxLength',
  'min',
  'max',
  'maxFiles',
  'maxWidth',
  'maxHeight',
  'minWidth',
  'minHeight',
] as const satisfies readonly (keyof DynamicValidationConfig)[]

const validationBooleanKeys = ['required', 'integer'] as const satisfies readonly (keyof DynamicValidationConfig)[]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDynamicFieldType(value: unknown): value is DynamicFieldType {
  return typeof value === 'string' && DYNAMIC_FIELD_TYPES.has(value)
}

function numberValue(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

function copyValidationConfig(source: Record<string, unknown>): DynamicValidationConfig {
  const result: DynamicValidationConfig = {}

  for (const key of validationStringKeys) {
    const value = source[key]
    if (typeof value === 'string') result[key] = value
  }

  for (const key of validationNumberKeys) {
    const value = numberValue(source[key])
    if (value !== undefined) result[key] = value
  }

  for (const key of validationBooleanKeys) {
    const value = source[key]
    if (typeof value === 'boolean') result[key] = value
  }

  // ***** Start Form Builder Testing *****
  const ruleMessages = source.ruleMessages
  if (ruleMessages !== undefined) {
    if (!isRecord(ruleMessages) || Object.values(ruleMessages).some((message) => typeof message !== 'string')) {
      throw new Error('The form contains invalid rule-specific validation messages')
    }
    result.ruleMessages = Object.fromEntries(
      Object.entries(ruleMessages).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    )
  }
  // **** End Form Builder Testing ****

  const acceptedFormats = source.acceptedFormats
  if (typeof acceptedFormats === 'string' || (Array.isArray(acceptedFormats) && acceptedFormats.every((item) => typeof item === 'string'))) {
    result.acceptedFormats = acceptedFormats
  }

  const accept = source.accept
  if (Array.isArray(accept) && accept.every((item) => typeof item === 'string')) {
    result.accept = accept
  }

  const acceptKey = source.acceptKey
  if (typeof acceptKey === 'string') result.acceptKey = acceptKey

  for (const key of ['maxSize', 'minSize'] as const) {
    const value = source[key]
    if (typeof value === 'number' || typeof value === 'string') result[key] = value
  }

  return result
}

// ***** Start Form Builder Testing *****
function normalizeValidations(source: unknown, required: boolean): DynamicValidationConfig {
  let result: DynamicValidationConfig = {}

  if (Array.isArray(source)) {
    for (const rule of source) {
      if (!isRecord(rule) || typeof rule.type !== 'string') {
        throw new Error('The form contains a validation rule without a valid type')
      }

      const ruleType = rule.type.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[-\s]/g, '_').toLowerCase()
      const value = rule.value
      const numericValue = numberValue(value)
      let messageRule = ruleType

      switch (ruleType) {
        case 'required':
          result.required = value === true || result.required === true
          break
        case 'min_length':
        case 'minlength':
          messageRule = 'minLength'
          if (numericValue !== undefined) result.minLength = numericValue
          break
        case 'max_length':
        case 'maxlength':
          messageRule = 'maxLength'
          if (numericValue !== undefined) result.maxLength = numericValue
          break
        case 'min':
        case 'minimum':
        case 'min_value':
          messageRule = 'min'
          if (numericValue !== undefined) result.min = numericValue
          break
        case 'max':
        case 'maximum':
        case 'max_value':
          messageRule = 'max'
          if (numericValue !== undefined) result.max = numericValue
          break
        case 'integer':
          result.integer = value === true
          break
        case 'pattern':
          if (typeof value === 'string') result.pattern = value
          break
        default:
          if (rule.type in VALIDATION_REGISTRY) {
            result.patternKey = rule.type
            messageRule = rule.type
          }
          else throw new Error(`The form uses unsupported validation rule "${rule.type}"`)
      }

      if (typeof rule.message === 'string' && rule.message.trim()) {
        result.ruleMessages = {
          ...result.ruleMessages,
          [messageRule]: rule.message,
        }
      }
    }
  } else if (source !== undefined && source !== null) {
    if (!isRecord(source)) {
      throw new Error('The form validation configuration must be an object or an array')
    }
    result = copyValidationConfig(source)
  }

  if (required) result.required = true
  return result
}

// ***** Start Form Builder Testing *****
function applyInputTypeValidations(type: string, validations: DynamicValidationConfig): DynamicValidationConfig {
  const patternByType: Record<string, string> = {
    email: 'email',
    url: 'url',
    tel: 'phone',
  }
  const patternKey = patternByType[type]
  const next = { ...validations }
  if (patternKey && !next.pattern && !next.patternKey) next.patternKey = patternKey
  if (type === 'password' && next.minLength === undefined) next.minLength = 8
  return next
}
// **** End Form Builder Testing ****
// **** End Form Builder Testing ****

function normalizeFieldName(value: string) {
  const normalized = value
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase()
  return /^[0-9]/.test(normalized) ? `_${normalized}` : normalized
}

// ***** Start Form Builder Testing *****
function normalizeOptionsAuth(value: unknown): DynamicOptionsAuth | undefined {
  if (!isRecord(value)) return undefined
  const type = value.type
  if (type !== undefined && typeof type !== 'string') return undefined
  const allowed = new Set(['none', 'bearer', 'jwt', 'api_key', 'custom'])
  if (typeof type === 'string' && !allowed.has(type)) return undefined
  return {
    ...(typeof type === 'string' ? { type: type as DynamicOptionsAuth['type'] } : {}),
    ...(typeof value.tokenRef === 'string' ? { tokenRef: value.tokenRef } : {}),
    ...(typeof value.refreshTokenRef === 'string' ? { refreshTokenRef: value.refreshTokenRef } : {}),
    ...(typeof value.headerName === 'string' ? { headerName: value.headerName } : {}),
    ...(typeof value.apiKeyParam === 'string' ? { apiKeyParam: value.apiKeyParam } : {}),
    ...(isRecord(value.headers)
      ? { headers: Object.fromEntries(Object.entries(value.headers).map(([k, v]) => [k, String(v)])) }
      : {}),
    ...(isRecord(value.queryParams)
      ? { queryParams: Object.fromEntries(Object.entries(value.queryParams).map(([k, v]) => [k, String(v)])) }
      : {}),
    ...(isRecord(value.body) ? { body: value.body as Record<string, unknown> } : {}),
  }
}

function normalizeOptionsSource(value: unknown, fieldName: string): DynamicOptionsSource {
  if (!isRecord(value) || typeof value.url !== 'string') {
    throw new Error(`Form field "${fieldName}" has invalid optionsSource`)
  }

  const stringKeys = ['dependsOn', 'dependsOnParam', 'searchParam', 'labelKey', 'valueKey'] as const
  if (stringKeys.some((key) => value[key] !== undefined && typeof value[key] !== 'string')) {
    throw new Error(`Form field "${fieldName}" has invalid optionsSource`)
  }
  if (value.searchable !== undefined && typeof value.searchable !== 'boolean') {
    throw new Error(`Form field "${fieldName}" has invalid optionsSource`)
  }
  if (value.external !== undefined && typeof value.external !== 'boolean') {
    throw new Error(`Form field "${fieldName}" has invalid optionsSource`)
  }
  if (value.apiCurl !== undefined && typeof value.apiCurl !== 'string') {
    throw new Error(`Form field "${fieldName}" has invalid optionsSource`)
  }

  const auth = value.auth !== undefined ? normalizeOptionsAuth(value.auth) : undefined

  return {
    url: value.url.replace(/\/+$/, ''),
    ...(typeof value.dependsOn === 'string' ? { dependsOn: value.dependsOn } : {}),
    ...(typeof value.dependsOnParam === 'string' ? { dependsOnParam: value.dependsOnParam } : {}),
    ...(typeof value.searchable === 'boolean' ? { searchable: value.searchable } : {}),
    ...(typeof value.searchParam === 'string' ? { searchParam: value.searchParam } : {}),
    minSearchLength: 2,
    ...(typeof value.external === 'boolean' ? { external: value.external } : {}),
    ...(typeof value.apiCurl === 'string' && value.apiCurl.trim() ? { apiCurl: value.apiCurl.trim() } : {}),
    ...(auth ? { auth } : {}),
    ...(typeof value.labelKey === 'string' ? { labelKey: value.labelKey } : {}),
    ...(typeof value.valueKey === 'string' ? { valueKey: value.valueKey } : {}),
  }
}
// **** End Form Builder Testing ****

function normalizeField(source: unknown, index: number): DynamicFieldConfig {
  if (!isRecord(source)) {
    throw new Error(`Form field ${index + 1} must be an object`)
  }

  const rawName = typeof source.fieldId === 'string' && source.fieldId.trim() ? source.fieldId : source.name
  if (typeof rawName !== 'string' || !rawName.trim()) {
    throw new Error(`Form field ${index + 1} is missing a field name`)
  }
  const name = normalizeFieldName(rawName)
  if (!name) {
    throw new Error(`Form field "${rawName}" cannot be converted to a valid field name`)
  }
  const type = typeof source.type === 'string' ? canonicalFieldType(source.type) : source.type
  if (!isDynamicFieldType(type)) {
    throw new Error(`Form field "${name}" uses unsupported input type "${String(source.type)}"`)
  }

  const options = source.options
  if (options !== undefined && !Array.isArray(options)) {
    throw new Error(`Form field "${name}" has invalid options`)
  }

  const parentFieldId = typeof source.parentFieldId === 'string' ? normalizeFieldName(source.parentFieldId) : undefined
  if (type === 'cascading_select' && !parentFieldId) {
    throw new Error(`Form field "${name}" must define a parentFieldId for cascading select`)
  }

  // ***** Start Form Builder Testing *****
  const locationOptionsMeta: Record<string, { labelKey: string; valueKey: string; dependsOnParam?: string }> = {
    '/states/active/list': { labelKey: 'state_name', valueKey: 'id' },
    '/districts/active/list': { labelKey: 'district_name', valueKey: 'id', dependsOnParam: 'state_id' },
    '/cities/active/list': { labelKey: 'name', valueKey: 'id', dependsOnParam: 'district_id' },
  }
  const optionsApiUrl = typeof source.optionsApiUrl === 'string' ? source.optionsApiUrl.replace(/\/+$/, '') : ''
  const optionsApiCurl = typeof source.optionsApiCurl === 'string' ? source.optionsApiCurl.trim() : ''
  const isExternalApi = source.optionsApiExternal === true
    || /^https?:\/\//i.test(optionsApiUrl)
    || Boolean(optionsApiCurl)
  const optionsSearchable = source.optionsSearchable !== false
  const fieldOptionsAuth = normalizeOptionsAuth(source.optionsAuth)
  const locationMeta = locationOptionsMeta[optionsApiUrl]
  const explicitLabelKey = typeof source.optionsLabelKey === 'string' ? source.optionsLabelKey.trim() : ''
  const explicitValueKey = typeof source.optionsValueKey === 'string' ? source.optionsValueKey.trim() : ''
  const chosenKeys = {
    ...(explicitLabelKey
      ? { labelKey: explicitLabelKey }
      : locationMeta
        ? { labelKey: locationMeta.labelKey }
        : {}),
    ...(explicitValueKey
      ? { valueKey: explicitValueKey }
      : locationMeta
        ? { valueKey: locationMeta.valueKey }
        : {}),
  }
  const existingOptionsSource = source.optionsSource !== undefined
    ? normalizeOptionsSource(source.optionsSource, name)
    : undefined
  const optionsSource = existingOptionsSource
    ? {
        ...existingOptionsSource,
        ...(locationMeta && !existingOptionsSource.labelKey && !explicitLabelKey
          ? { labelKey: locationMeta.labelKey, valueKey: existingOptionsSource.valueKey ?? locationMeta.valueKey }
          : {}),
        ...chosenKeys,
        ...(locationMeta?.dependsOnParam && !existingOptionsSource.dependsOnParam
          ? { dependsOnParam: locationMeta.dependsOnParam }
          : {}),
        searchable: existingOptionsSource.searchable ?? optionsSearchable,
        minSearchLength: 2,
        external: existingOptionsSource.external ?? isExternalApi,
        apiCurl: existingOptionsSource.apiCurl ?? (optionsApiCurl || undefined),
        auth: existingOptionsSource.auth ?? fieldOptionsAuth,
      }
    : optionsApiUrl
      ? {
          url: optionsApiUrl,
          searchable: optionsSearchable,
          minSearchLength: 2,
          external: isExternalApi,
          ...(optionsApiCurl ? { apiCurl: optionsApiCurl } : {}),
          ...(fieldOptionsAuth ? { auth: fieldOptionsAuth } : {}),
          ...(parentFieldId
            ? {
                dependsOn: parentFieldId,
                dependsOnParam: locationMeta?.dependsOnParam ?? String(source.parentFieldId),
              }
            : {}),
          ...chosenKeys,
        }
      : undefined
  // **** End Form Builder Testing ****

  const normalizedOptions = (options ?? []).map((option, optionIndex) => {
    if (typeof option === 'string') return { label: option, value: option }
    if (!isRecord(option) || typeof option.label !== 'string' || (typeof option.value !== 'string' && typeof option.value !== 'number')) {
      throw new Error(`Form field "${name}" option ${optionIndex + 1} is invalid`)
    }
    return { label: option.label, value: String(option.value) }
  })

  const tableColumns = type === 'table' ? normalizeTableColumns(source.tableColumns) : undefined

  const events = normalizeFieldEvents(source.events)
  const field: DynamicFieldConfig = {
    ...source,
    name,
    label: typeof source.label === 'string' && source.label.trim() ? source.label : rawName.trim(),
    type,
    options: normalizedOptions,
    events: events.length > 0 ? events : undefined,
    ...(parentFieldId ? { parentFieldId } : {}),
    ...(optionsSource ? { optionsSource } : {}),
    ...(tableColumns ? { tableColumns } : type === 'table' ? { tableColumns: [] } : {}),
    validations: applyInputTypeValidations(String(type), normalizeValidations(source.validations, source.required === true)),
  }

  return applyUploadDefaults(field)
}

function applyUploadDefaults(field: DynamicFieldConfig): DynamicFieldConfig {
  if (field.type === 'multi-image') {
    return {
      ...field,
      uploadUrl: field.uploadUrl || IMAGE_LIBRARY_URL,
      fetchUrl: field.fetchUrl || IMAGE_LIBRARY_URL,
      validations: {
        ...field.validations,
        accept: field.validations?.accept?.length ? field.validations.accept : [...IMAGE_UPLOAD_ACCEPT],
      },
    }
  }
  if (field.type === 'multi-file') {
    return {
      ...field,
      uploadUrl: field.uploadUrl || FORM_UPLOADS_URL,
      validations: {
        ...field.validations,
        accept: field.validations?.accept?.length ? field.validations.accept : [...FILE_UPLOAD_ACCEPT],
      },
    }
  }
  return field
}

export function normalizeDynamicFormSchema(formId: string, source: unknown): DynamicFormSchema {
  if (!isRecord(source) || !Array.isArray(source.fields)) {
    throw new Error('The server returned an invalid form configuration')
  }

  const schema: DynamicFormSchema = {
    formId: typeof source.formId === 'string' && source.formId.trim() ? source.formId : formId,
    fields: source.fields.map(normalizeField),
  }

  const title = source.title ?? source.formName ?? source.name
  if (typeof title === 'string') schema.title = title
  if (typeof source.submitUrl === 'string') schema.submitUrl = source.submitUrl
  if (typeof source.className === 'string') schema.className = source.className
  if (typeof source.customCss === 'string') schema.customCss = source.customCss

  return schema
}

function normalizeFieldEvents(value: unknown): Array<{ code: string; script: string }> {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const record = item as { code?: unknown; script?: unknown }
    const code = typeof record.code === 'string' ? record.code.trim().toLowerCase() : ''
    if (!/^on[a-z][a-z0-9]*$/.test(code)) return []
    return [{ code, script: typeof record.script === 'string' ? record.script : '' }]
  })
}

class FormsApi extends BaseService {
  // GET /forms?formaction=<formId> — a stored JSON form definition (local storage now, S3
  // later, transparent to the client). Query params are folded into an encrypted
  // `?request_data=` string by apiClient.ts, same as every other GET with params; the response
  // envelope's `response_data` is decrypted/unwrapped the same way too, so this needs no special
  // handling beyond BaseService's usual `.data` unwrap.
  async fetchSchema(formId: string) {
    const form = await this.get<unknown>('/forms', { params: { formaction: `${formId}.json` } })
    return normalizeDynamicFormSchema(formId, form)
  }
}

const formsApi = new FormsApi()

/**
 * Loads a server-driven form schema by id. `entityId` only matters to the mock's product-form
 * demo (it seeds per-product default values into the schema); the real /forms endpoint has no
 * use for it — a record's actual field values come from `initialData` on
 * `DynamicFormContainer`, not from the schema fetch itself.
 */
export async function fetchFormSchema(formId: string, entityId?: string): Promise<DynamicFormSchema> {
  if (MOCK_ONLY_FORM_IDS.has(formId)) {
    return mockFetchFormSchema(formId, entityId)
  }

  return formsApi.fetchSchema(formId)
}
