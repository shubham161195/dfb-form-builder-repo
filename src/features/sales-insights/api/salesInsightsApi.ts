import { BaseService } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { toBackendListQuery } from '@/lib/api/listQuery'
import type { ImportSummary } from '@/types'
import type {
  SalesInsight,
  CreateSalesInsightInput,
  UpdateSalesInsightInput,
  SalesInsightsListParams,
  SalesInsightsListResult,
} from '@/features/sales-insights/types'

type BackendSalesInsightRecord = Omit<SalesInsight, 'id'> & { id: number | string }

type BackendSalesInsightsListResult = {
  data: BackendSalesInsightRecord[]
  pagination?: { total_records?: number | string }
}

function toSalesInsight(record: BackendSalesInsightRecord): SalesInsight {
  return { ...record, id: String(record.id) }
}

function toSalesInsightsListResult(result: BackendSalesInsightsListResult): SalesInsightsListResult {
  const total = Number(result.pagination?.total_records ?? result.data.length)
  return {
    data: result.data.map(toSalesInsight),
    total: Number.isFinite(total) ? total : result.data.length,
  }
}

class SalesInsightsApi extends BaseService {
  // toBackendListQuery maps this app's internal camelCase list params (page/pageSize/sortBy/
  // sortDirection) to the backend's real query contract (page/limit/sort_by/sort_order); any
  // other params (status, include_approval, ...) pass through unchanged via `extra`.
  async list(params: SalesInsightsListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendSalesInsightsListResult>(API_ENDPOINTS.salesInsights, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toSalesInsightsListResult(result)
  }

  // Flat, active-only list for populating dropdowns elsewhere (not used by this module's own
  // list page — that's ListParams-driven pagination via list() above). Infrastructure only until
  // another module needs this one as a reference-data source; see the generator README.
  async activeList(params: SalesInsightsListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendSalesInsightsListResult>(API_ENDPOINTS.salesInsightsActiveList, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toSalesInsightsListResult(result)
  }

  async getById(id: string) {
    return toSalesInsight(await this.get<BackendSalesInsightRecord>(API_ENDPOINTS.salesInsight(id)))
  }

  async create(input: CreateSalesInsightInput) {
    return toSalesInsight(await this.post<BackendSalesInsightRecord>(API_ENDPOINTS.salesInsights, input))
  }

  async update(input: UpdateSalesInsightInput) {
    const { id, ...rest } = input
    return toSalesInsight(await this.put<BackendSalesInsightRecord>(API_ENDPOINTS.salesInsight(id), rest))
  }

  remove(id: string) {
    return this.delete<void>(API_ENDPOINTS.salesInsight(id))
  }

  // Binary template download (CSV/Excel), NOT encrypted — unlike every other response in this
  // app, this one is a raw file, so it bypasses BaseService the same way exportExcel() does.
  async downloadImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    const response = await api.get<Blob>(API_ENDPOINTS.salesInsightsImport, {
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
    return this.post<ImportSummary>(API_ENDPOINTS.salesInsightsImport, body, {
      headers: { 'Content-Type': undefined },
    })
  }

  // Bypasses BaseService: request() always does response.data.data, which would break on a
  // binary body — same pattern as role-permissions/api/rolePermissionsApi.ts's exportExcel. The
  // blob still flows through the shared request/response interceptors (query encryption etc.),
  // only the response itself is left alone.
  async exportExcel(params: SalesInsightsListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const response = await api.get<Blob>(API_ENDPOINTS.salesInsightsExportExcel, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
      responseType: 'blob',
    })
    return response.data
  }
}

export const salesInsightsApi = new SalesInsightsApi()
