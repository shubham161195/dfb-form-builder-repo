import { BaseService } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { toBackendListQuery } from '@/lib/api/listQuery'
import type { ImportSummary } from '@/types'
import type {
  PricePlan,
  CreatePricePlanInput,
  UpdatePricePlanInput,
  PricePlansListParams,
  PricePlansListResult,
} from '@/features/price-plans/types'

type BackendPricePlanRecord = Omit<PricePlan, 'id'> & { id: number | string }

type BackendPricePlansListResult = {
  data: BackendPricePlanRecord[]
  pagination?: { total_records?: number | string }
}

function toPricePlan(record: BackendPricePlanRecord): PricePlan {
  return { ...record, id: String(record.id) }
}

function toPricePlansListResult(result: BackendPricePlansListResult): PricePlansListResult {
  const total = Number(result.pagination?.total_records ?? result.data.length)
  return {
    data: result.data.map(toPricePlan),
    total: Number.isFinite(total) ? total : result.data.length,
  }
}

class PricePlansApi extends BaseService {
  // toBackendListQuery maps this app's internal camelCase list params (page/pageSize/sortBy/
  // sortDirection) to the backend's real query contract (page/limit/sort_by/sort_order); any
  // other params (status, include_approval, ...) pass through unchanged via `extra`.
  async list(params: PricePlansListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendPricePlansListResult>(API_ENDPOINTS.pricePlans, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toPricePlansListResult(result)
  }

  // Flat, active-only list for populating dropdowns elsewhere (not used by this module's own
  // list page — that's ListParams-driven pagination via list() above). Infrastructure only until
  // another module needs this one as a reference-data source; see the generator README.
  async activeList(params: PricePlansListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendPricePlansListResult>(API_ENDPOINTS.pricePlansActiveList, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toPricePlansListResult(result)
  }

  async getById(id: string) {
    return toPricePlan(await this.get<BackendPricePlanRecord>(API_ENDPOINTS.pricePlan(id)))
  }

  async create(input: CreatePricePlanInput) {
    return toPricePlan(await this.post<BackendPricePlanRecord>(API_ENDPOINTS.pricePlans, input))
  }

  async update(input: UpdatePricePlanInput) {
    const { id, ...rest } = input
    return toPricePlan(await this.put<BackendPricePlanRecord>(API_ENDPOINTS.pricePlan(id), rest))
  }

  remove(id: string) {
    return this.delete<void>(API_ENDPOINTS.pricePlan(id))
  }

  // Binary template download (CSV/Excel), NOT encrypted — unlike every other response in this
  // app, this one is a raw file, so it bypasses BaseService the same way exportExcel() does.
  async downloadImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    const response = await api.get<Blob>(API_ENDPOINTS.pricePlansImport, {
      params: { format },
      responseType: 'blob',
    })
    return response.data
  }

  // multipart/form-data upload — apiClient.ts's encryptRequestConfig skips encryption for
  // FormData bodies automatically (see fileUploadService.ts for the same pattern), but the
  // response is the normal encrypted envelope like every other endpoint, so this goes through
  // BaseService as usual. Valid rows are imported even if others in the same file fail, so a
  // non-2xx response here means the whole request was rejected (bad file, too large, no
  // permission, ...), not a per-row failure — those come back inside the ImportSummary payload.
  importFile(file: File) {
    const body = new FormData()
    body.append('file', file)
    return this.post<ImportSummary>(API_ENDPOINTS.pricePlansImport, body, {
      headers: { 'Content-Type': undefined },
    })
  }

  // Bypasses BaseService: request() always does response.data.data, which would break on a
  // binary body — same pattern as role-permissions/api/rolePermissionsApi.ts's exportExcel. The
  // blob still flows through the shared request/response interceptors (query encryption etc.),
  // only the response itself is left alone.
  async exportExcel(params: PricePlansListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const response = await api.get<Blob>(API_ENDPOINTS.pricePlansExportExcel, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
      responseType: 'blob',
    })
    return response.data
  }
}

export const pricePlansApi = new PricePlansApi()
