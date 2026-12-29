export type RecordStatus = 'active' | 'inactive'
export type FormStatus = 'draft' | 'published'

export type InputTypeDefinition = {
  id: string
  name: string
  code: string
  description: string
  icon: string
  supportedAttributes: string[]
  status: RecordStatus
  createdAt: string
  updatedAt: string
}

export type ValidationDefinition = {
  id: string
  name: string
  code: string
  dataType: string
  parameterSchema: string
  defaultMessage: string
  applicableInputTypes: string[]
  status: RecordStatus
  createdAt: string
  updatedAt: string
}

export type JsEventDefinition = {
  id: string
  name: string
  code: string
  description: string
  applicableInputTypes: string[]
  status: RecordStatus
  createdAt: string
  updatedAt: string
}

export type FormFieldEvent = {
  code: string
  script: string
}

export type FormFieldValidation = {
  type: string
  value: string | number | boolean
  message?: string
}

export type FormFieldOption = {
  label: string
  value: string
}

export type FormSeoConfiguration = {
  enabled: boolean
  title: string
  description: string
  keywords: string
}

export type FormFieldDefinition = {
  id: string
  fieldId: string
  label: string
  className: string
  placeholder: string
  defaultValue: string
  type: string
  options: FormFieldOption[]
  tableColumns?: string[]
  /** When false, the module listing hides this column. Defaults to true (checked). */
  showInList?: boolean
  validations: FormFieldValidation[]
  /** Event scripts selected from the JavaScript Events catalog. */
  events?: FormFieldEvent[]
  parentFieldId?: string
  optionsApiUrl?: string
  optionsSearchable?: boolean
  /** Response property shown in the dropdown. */
  optionsLabelKey?: string
  /** Response property saved with the submission. */
  optionsValueKey?: string
  optionsApiExternal?: boolean
  /** Full curl command (or absolute URL) for third-party option APIs — resolved on the server proxy only. */
  optionsApiCurl?: string
  moduleUrl?: string
}

export type FormDefinition = {
  id: string
  formId: string
  formName: string
  description: string
  seo?: FormSeoConfiguration
  version: number
  status: FormStatus
  isActive?: boolean
  moduleUrl?: string
  /** Author CSS for this form. Renderers scope it to the form root. */
  customCss?: string
  fields: FormFieldDefinition[]
  createdAt: string
  updatedAt: string
  publishedAt?: string
}

export type Submission = {
  id: string
  formId: string
  formName: string
  submittedAt: string
  submittedBy: string
  status: 'received' | 'processed'
  values: Record<string, unknown>
}

export type AuditLog = {
  id: string
  action: string
  entity: string
  entityId: string
  actor: string
  timestamp: string
  details: string
}

export type AdminSnapshot = {
  inputTypes: InputTypeDefinition[]
  validations: ValidationDefinition[]
  jsEvents: JsEventDefinition[]
  forms: FormDefinition[]
  submissions: Submission[]
  auditLogs: AuditLog[]
}
