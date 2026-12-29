import axios from 'axios'
import { BaseService, type ApiEnvelope } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { errorHandler } from '@/services/errorHandler'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'

export type CreateModuleField = {
  name: string
  type: 'string' | 'number' | 'boolean' | 'json'
  required: boolean
}

export type CreateModuleRequest = {
  module_name: string
  form_id: string
  fields: CreateModuleField[]
  module_url?: string
  moduleUrl?: string
  replace_active_job?: boolean
}

export class ModuleBuildRestartingError extends Error {
  constructor() {
    super('The server is restarting after the module build.')
    this.name = 'ModuleBuildRestartingError'
  }
}

export class ModuleCreationBusyError extends Error {
  readonly activeJob: CreateModuleJob

  constructor(activeJob: CreateModuleJob) {
    super(`Module creation is already ${activeJob.status} for '${activeJob.module_name}'.`)
    this.name = 'ModuleCreationBusyError'
    this.activeJob = activeJob
  }
}

export type CreateModuleJob = {
  job_id: string
  module_name: string
  form_id?: string
  status: 'queued' | 'running' | 'completed' | 'failed'
  created_at: string
  updated_at: string
  status_url: string
  fields_list: Array<{ name: string; type: string }>
  result?: { command: string; fields: string; added_files: string[]; injected_files: string[]; output: string; prisma_regenerated: boolean }
  error?: string
}

type FormJsonField = {
  fieldId?: string
  name?: string
  type: string
  options?: unknown[]
  optionsApiUrl?: string
  validations?: Array<{ type: string }>
  required?: boolean
  tableColumns?: string[]
}

function normalizeModuleFieldName(value: string) {
  const normalized = value
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase()
  return /^[0-9]/.test(normalized) ? `_${normalized}` : normalized
}

export function mapFormJsonFields(fields: FormJsonField[]): CreateModuleField[] {
  return fields.flatMap((field) => {
    // ***** Start Form Builder Testing *****
    if (['button', 'reset', 'submit', 'image'].includes(field.type)) return []
    // **** End Form Builder Testing ****
    const rawName = field.fieldId?.trim() || field.name?.trim()
    if (!rawName) return []
    const name = normalizeModuleFieldName(rawName)
    if (!name) {
      throw new Error(`Field name "${rawName}" cannot be converted to a valid module field name`)
    }
    // ***** Start Form Builder Testing *****
    // An options API store key is an opaque id from that API (a local row id or a
    // third-party key). Keep it as text so it is saved as entered and is not turned
    // into a foreign key that only accepts a local integer.
    // **** End Form Builder Testing ****
    const isJsonCollection = ['multiselect', 'multi-select', 'multi-image', 'multi-images', 'multi-file', 'multi-files', 'table'].includes(field.type)
    const type = isJsonCollection
      ? 'json'
      : field.type === 'number' || field.type === 'range'
      ? 'number'
      : field.type === 'switch' || (field.type === 'checkbox' && !field.options?.length)
        ? 'boolean'
        : field.type === 'checkbox'
          ? 'json'
          : 'string'
    // ***** Start Form Builder Testing *****
    const required = field.required ?? (field.validations
      ? field.validations.some((validation) => validation.type === 'required')
      : true)
    return [{ name, type, required }]
    // **** End Form Builder Testing ****
  })
}

class FormModuleApi extends BaseService {
  async create(input: CreateModuleRequest) {
    try {
      const response = await api.request<ApiEnvelope<CreateModuleJob>>({
        method: 'POST',
        url: API_ENDPOINTS.formModuleCreation,
        data: input,
        // ***** Start Form Builder Testing *****
        timeout: 0,
        // **** End Form Builder Testing *****
      })
      return response.data.data
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      if (axios.isAxiosError(error) && (status === undefined || status === 502 || status === 503 || status === 504)) {
        throw new ModuleBuildRestartingError()
      }
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const body = error.response.data as { errors?: { code?: string; active_job?: CreateModuleJob } }
        if (body.errors?.code === 'MODULE_CREATION_ACTIVE' && body.errors.active_job) {
          throw new ModuleCreationBusyError(body.errors.active_job)
        }
      }
      throw errorHandler.handle(error)
    }
  }

  async exists(moduleName: string) {
    const result = await this.get<{ module_name: string; exists: boolean }>(API_ENDPOINTS.formModuleCreationExists, {
      params: { module_name: moduleName },
    })
    return result.exists
  }

  getJob(jobId: string) {
    return this.get<CreateModuleJob>(API_ENDPOINTS.formModuleCreationJob(jobId))
  }

  async getLatestJob(formId: string, moduleName: string) {
    const result = await this.get<{ module_name: string; job: CreateModuleJob | null }>(
      API_ENDPOINTS.formModuleCreationStatus,
      { params: { form_id: formId, module_name: moduleName } },
    )
    return result.job
  }
}

const formModuleApi = new FormModuleApi()

export const createModule = (input: CreateModuleRequest) => formModuleApi.create(input)
export const checkModuleExists = (moduleName: string) => formModuleApi.exists(moduleName)
export const getModuleCreationJob = (jobId: string) => formModuleApi.getJob(jobId)
export const getLatestModuleCreationJob = (formId: string, moduleName: string) => formModuleApi.getLatestJob(formId, moduleName)

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

export async function waitForModuleCreation(jobId: string, options: { pollIntervalMs?: number; timeoutMs?: number } = {}) {
  const pollIntervalMs = options.pollIntervalMs ?? 1000
  const deadline = Date.now() + (options.timeoutMs ?? 300_000)

  while (Date.now() < deadline) {
    const job = await formModuleApi.getJob(jobId)
    if (job.status === 'completed') return job
    if (job.status === 'failed') throw new Error(job.error || 'Backend module generation failed')
    await wait(pollIntervalMs)
  }

  throw new Error('Backend module generation is still running. Retry to check this job again.')
}
