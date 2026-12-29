export type PublishedFormOption = string | { label: string; value: string | number }

export type PublishedValidation =
  | string
  | { code?: string; type?: string; value?: unknown; message?: string; pattern?: string }

export type PublishedFormField = {
  fieldId: string
  type: string
  label: string
  required?: boolean
  validations?: PublishedValidation[] | Record<string, unknown>
  placeholder?: string
  className?: string
  options?: PublishedFormOption[]
  parentFieldId?: string
  optionsApiUrl?: string
  optionsLabelKey?: string
  optionsValueKey?: string
  optionsApiCurl?: string
  optionsApiExternal?: boolean
  min?: number
  max?: number
  defaultValue?: string | number | boolean | null
  events?: Array<{ code: string; script: string }>
}

export type PublishedForm = {
  id?: string
  formId?: string
  name: string
  version: number
  status: string
  customCss?: string
  fields: PublishedFormField[]
}

export type PublishedFormSubmission = {
  data: Record<string, unknown>
}