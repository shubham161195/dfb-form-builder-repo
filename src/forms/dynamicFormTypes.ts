export type DynamicFieldType =
  | 'text'
  | 'number'
  | 'time'
  | 'date'
  | 'datetime-local'
  | 'email'
  | 'select'
  | 'cascading_select'
  | 'password'
  | 'month'
  | 'search'
  | 'tel'
  | 'url'
  | 'week'
  | 'button'
  | 'image'
  | 'reset'
  | 'submit'
  | 'field-array'
  | 'textarea'
  | 'radio'
  | 'checkbox'
  | 'multi-select'
  | 'multi-image'
  | 'multi-file'
  | 'range'
  | 'color'
  | 'switch'
  | 'stepper'
  | 'file'
  | 'rating'
  | 'sku-menu-card'
  | 'table'
  /** Wire-only value (e.g. image-library id). Not rendered in the UI. */
  | 'hidden'

export interface DynamicFieldOption {
  label: string
  value: string
}

/** A single sellable variation of a SKU (e.g. "Regular", "Large") with its own price — the shape
 * a 'sku-menu-card' field stores per checked variation. */
export interface SkuVariation {
  name: string
  price: number
}

/**
 * Config for a 'sku-menu-card' field: a repeatable list of menu items, each built by picking a
 * SKU and then checking off which of its variations (sku_type) belong on the menu, with an
 * editable price per checked variation. See forms/DynamicSkuMenuCard.tsx.
 */
export interface DynamicSkuMenuCardConfig {
  /** Where the SKU picker's option list comes from, e.g. { url: '/skus/active/list' }. */
  skuSource: DynamicOptionsSource
  /** Endpoint for a single SKU's full record, including its variations. '{id}' is replaced with
   * the selected SKU's id, e.g. '/skus/{id}'. */
  skuDetailUrl: string
  /** Key on the SKU detail response holding its variation array. Defaults to 'sku_types'. */
  variationsKey?: string
  /** Keys each variation carries its name/price under, if not already {name, price}. */
  variationNameKey?: string
  variationPriceKey?: string
}

/**
 * Sources a select/multi-select field's options from an API endpoint instead of a static
 * `options` array — for reference data (countries, states, active branches, ...) that's too
 * large, too dynamic, or too shared to duplicate into every form schema.
 */
export type DynamicOptionsAuthType = 'none' | 'bearer' | 'jwt' | 'api_key' | 'custom'

export interface DynamicOptionsAuth {
  type?: DynamicOptionsAuthType
  /** Access token or API key. Use `env:VAR_NAME` so only the server resolves secrets (external APIs). */
  tokenRef?: string
  /** Optional refresh token ref (`env:…`) — reserved for future refresh flows; stored server-side only. */
  refreshTokenRef?: string
  headerName?: string
  apiKeyParam?: string
  headers?: Record<string, string>
  queryParams?: Record<string, string>
  body?: Record<string, unknown>
}

export interface DynamicOptionsSource {
  /** Endpoint to fetch options from. Resolved through `fetchFieldOptions` (services/dynamicFieldOptionsService), not `field.optionsSource.url` directly. */
  url: string
  /** Name of another field in this form that gates and parameterizes this fetch (e.g. "country" for a "state" field). Omit for a field with no dependency. */
  dependsOn?: string
  /** Query param name the dependency's value is sent under. Defaults to `dependsOn`. */
  dependsOnParam?: string
  /**
   * When true, the field renders as a typeahead combobox: the user types to filter, and options
   * are re-fetched (debounced) with the query appended as `searchParam` (default `search`).
   */
  searchable?: boolean
  /** Query param name for the typeahead search string. Defaults to `search`. */
  searchParam?: string
  /** Minimum typed characters before a search request is sent. Defaults to `2`. */
  minSearchLength?: number
  /** When true, requests go through the backend proxy (required for absolute http(s) URLs). */
  external?: boolean
  auth?: DynamicOptionsAuth
  /** cURL command or absolute URL for third-party lookups (server proxy only). */
  apiCurl?: string
  /** Key to read the option label from when the endpoint doesn't already return `{label, value}`. */
  labelKey?: string
  /** Key to read the option value from when the endpoint doesn't already return `{label, value}`. */
  valueKey?: string
}

/**
 * Gates whether a field is rendered/validated based on another field's current value —
 * e.g. only show/require "gstin" when "hasGst" is checked. Exactly one of `equals`/`notEquals`/`in`
 * should be set; if more than one is set they're evaluated in that order.
 */
export interface DynamicVisibilityRule {
  /** Name of the field whose value this rule reads. */
  field: string
  equals?: unknown
  notEquals?: unknown
  in?: unknown[]
}

export interface DynamicValidationConfig {
  required?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  integer?: boolean
  /** Hardcoded regex source string */
  pattern?: string
  /** Key into the frontend-owned VALIDATION_REGISTRY (forms/validationRegistry.ts) — never sent by the API. */
  patternKey?: string
  /** Key into VALIDATION_MESSAGES. Optional override; prefer catalog defaults resolved from the failed rule. */
  messageKey?: string
  /** Literal message text. Prefer `messageKey` when the same message is reused. */
  customErrorMessage?: string
  // ***** Start Form Builder Testing *****
  ruleMessages?: Record<string, string>
  // **** End Form Builder Testing ****
  /** File fields: maximum number of files allowed. */
  maxFiles?: number
  /**
   * File category from the API (e.g. `image`, `pdf`, `document`, `video`, `audio`, `excel`, `any`).
   * When `acceptedFormats` is omitted, the engine loads the preset from FILE_ACCEPT_REGISTRY.
   */
  type?: string
  /**
   * Explicit formats from the API — comma-separated (`"jpg, png"`) or an array.
   * When provided (non-empty), this overrides the `type` preset.
   */
  acceptedFormats?: string | string[]
  /** @deprecated Prefer `type` + `acceptedFormats`. Inline MIME/extension list. */
  accept?: string[]
  /** @deprecated Prefer `type` (e.g. `image`). Key into FILE_ACCEPT_REGISTRY. */
  acceptKey?: string
  /** File fields: maximum file size in bytes. Omit / empty = no max-size limit. */
  maxSize?: number | string
  /** File fields: minimum file size in bytes. Omit / empty = no min-size limit. */
  minSize?: number | string
  /** File fields (images): maximum pixel width. */
  maxWidth?: number
  /** File fields (images): maximum pixel height. */
  maxHeight?: number
  /** File fields (images): minimum pixel width. */
  minWidth?: number
  /** File fields (images): minimum pixel height. */
  minHeight?: number
}

/** Serialized file payload stored in dynamic form state (upload + edit/pre-populate). */
export interface DynamicUploadedFile {
  id?: string
  name: string
  size?: number
  type: string
  url?: string
  /** Local object URL for instant image thumbnails (revoked on remove/unmount). */
  previewUrl?: string
  /** Raw File kept for Retry / real multipart upload; not sent via form `onChange`. */
  originalFile?: File
  progress?: number
  status: 'uploading' | 'success' | 'error'
  errorMessage?: string
}

export interface DynamicFieldConfig {
  name: string
  label: string
  type: DynamicFieldType
  /** DOM id for the control (and label htmlFor). Falls back to `name` when omitted. */
  id?: string
  /** Extra class on the field wrapper (for form-level styling hooks). */
  className?: string
  /** Extra class on the input/control element. */
  inputClassName?: string
  placeholder?: string
  defaultValue?: string | number | boolean | string[] | null
  value?: unknown
  /** Static options for select/multi-select/radio. Ignored on a field that also sets `optionsSource`. */
  options?: DynamicFieldOption[]
  /** Column headers for `table` fields — saved on the form definition, not in submissions. */
  tableColumns?: string[]
  /** Fetches select/multi-select options from an API instead of using `options`. */
  optionsSource?: DynamicOptionsSource
  /** For cascading selects: the sibling field whose selected value parameterizes the lookup. */
  parentFieldId?: string
  /** Hides this field (and skips its validation) unless the rule matches the current form values. */
  visibleWhen?: DynamicVisibilityRule
  /**
   * Whether a listing built from this schema (see forms/useDynamicColumns.ts) should show this
   * field as a table column. Defaults to true when omitted; set to false in the form builder
   * to hide the column. Submit/reset/button/hidden controls are never listable.
   */
  showInList?: boolean
  validations?: DynamicValidationConfig
  subFields?: DynamicFieldConfig[]
  /** Config for the 'sku-menu-card' field type. Required when `type` is 'sku-menu-card'. */
  skuMenuCard?: DynamicSkuMenuCardConfig
  /**
   * File fields: multipart upload endpoint. Demo paths listed in
   * `fileUploadService` MOCK_ONLY_UPLOAD_URLS stay mocked; any other path hits the real API.
   */
  uploadUrl?: string
  /**
   * File fields: GET endpoint to reload an uploaded file on edit.
   * Use a collection path (`/image-libraries`) — the stored id is appended as `/{id}` —
   * or a template with `{id}` (`/image-libraries/{id}`).
   */
  fetchUrl?: string
  /**
   * File fields: DELETE endpoint when the user removes (✕) an uploaded file.
   * Same path rules as `fetchUrl` (`/image-libraries` → DELETE `/image-libraries/{id}`).
   */
  deleteUrl?: string
  /**
   * File fields: name of a sibling `hidden` field that should receive the first successful
   * upload's id (e.g. image-library id). Cleared when the file slot is empty.
   */
  idField?: string
  /** Catalog event scripts. Executed only for this field, inside the form root. */
  events?: Array<{ code: string; script: string }>
}

export interface DynamicFormSchema {
  formId: string
  title?: string
  submitUrl?: string
  /** Optional class on the form root for page-specific styling. */
  className?: string
  /** Author CSS. Applied only after it is scoped to this form. */
  customCss?: string
  fields: DynamicFieldConfig[]
}
