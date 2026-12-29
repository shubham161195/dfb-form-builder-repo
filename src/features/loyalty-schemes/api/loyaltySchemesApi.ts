import { BaseService } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { toBackendListQuery } from '@/lib/api/listQuery'
import type { ImportSummary } from '@/types'
import type {
  LoyaltyScheme,
  CreateLoyaltySchemeInput,
  UpdateLoyaltySchemeInput,
  LoyaltySchemesListParams,
  LoyaltySchemesListResult,
} from '@/features/loyalty-schemes/types'

type BackendLoyaltySchemeRecord = Omit<LoyaltyScheme, 'id'> & { id: number | string }

type BackendLoyaltySchemesListResult = {
  data: BackendLoyaltySchemeRecord[]
  pagination?: { total_records?: number | string }
}

function toLoyaltyScheme(record: BackendLoyaltySchemeRecord): LoyaltyScheme {
  return { ...record, id: String(record.id) }
}

function toLoyaltySchemesListResult(result: BackendLoyaltySchemesListResult): LoyaltySchemesListResult {
  const total = Number(result.pagination?.total_records ?? result.data.length)
  return {
    data: result.data.map(toLoyaltyScheme),
    total: Number.isFinite(total) ? total : result.data.length,
  }
}

class LoyaltySchemesApi extends BaseService {
  // toBackendListQuery maps this app's internal camelCase list params (page/pageSize/sortBy/
  // sortDirection) to the backend's real query contract (page/limit/sort_by/sort_order); any
  // other params (status, include_approval, ...) pass through unchanged via `extra`.
  async list(params: LoyaltySchemesListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendLoyaltySchemesListResult>(API_ENDPOINTS.loyaltySchemes, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toLoyaltySchemesListResult(result)
  }

  // Flat, active-only list for populating dropdowns elsewhere (not used by this module's own
  // list page — that's ListParams-driven pagination via list() above). Infrastructure only until
  // another module needs this one as a reference-data source; see the generator README.
  async activeList(params: LoyaltySchemesListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendLoyaltySchemesListResult>(API_ENDPOINTS.loyaltySchemesActiveList, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toLoyaltySchemesListResult(result)
  }

  async getById(id: string) {
    return toLoyaltyScheme(await this.get<BackendLoyaltySchemeRecord>(API_ENDPOINTS.loyaltyScheme(id)))
  }

  async create(input: CreateLoyaltySchemeInput) {
    return toLoyaltyScheme(await this.post<BackendLoyaltySchemeRecord>(API_ENDPOINTS.loyaltySchemes, input))
  }

  async update(input: UpdateLoyaltySchemeInput) {
    const { id, ...rest } = input
    return toLoyaltyScheme(await this.put<BackendLoyaltySchemeRecord>(API_ENDPOINTS.loyaltyScheme(id), rest))
  }

  remove(id: string) {
    return this.delete<void>(API_ENDPOINTS.loyaltyScheme(id))
  }

  // Binary template download (CSV/Excel), NOT encrypted — unlike every other response in this
  // app, this one is a raw file, so it bypasses BaseService the same way exportExcel() does.
  async downloadImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    const response = await api.get<Blob>(API_ENDPOINTS.loyaltySchemesImport, {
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
    return this.post<ImportSummary>(API_ENDPOINTS.loyaltySchemesImport, body, {
      headers: { 'Content-Type': undefined },
    })
  }

  // Bypasses BaseService: request() always does response.data.data, which would break on a
  // binary body — same pattern as role-permissions/api/rolePermissionsApi.ts's exportExcel. The
  // blob still flows through the shared request/response interceptors (query encryption etc.),
  // only the response itself is left alone.
  async exportExcel(params: LoyaltySchemesListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const response = await api.get<Blob>(API_ENDPOINTS.loyaltySchemesExportExcel, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
      responseType: 'blob',
    })
    return response.data
  }
}

export const loyaltySchemesApi = new LoyaltySchemesApi()
