import { BaseService } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { toBackendListQuery } from '@/lib/api/listQuery'
import type { ImportSummary } from '@/types'
import type {
  QaComprehensiveFieldCoverage20261105,
  CreateQaComprehensiveFieldCoverage20261105Input,
  UpdateQaComprehensiveFieldCoverage20261105Input,
  QaComprehensiveFieldCoverage20261105sListParams,
  QaComprehensiveFieldCoverage20261105sListResult,
} from '@/features/qa-comprehensive-field-coverage20261105s/types'

type BackendQaComprehensiveFieldCoverage20261105Record = Omit<QaComprehensiveFieldCoverage20261105, 'id'> & { id: number | string }

type BackendQaComprehensiveFieldCoverage20261105sListResult = {
  data: BackendQaComprehensiveFieldCoverage20261105Record[]
  pagination?: { total_records?: number | string }
}

function toQaComprehensiveFieldCoverage20261105(record: BackendQaComprehensiveFieldCoverage20261105Record): QaComprehensiveFieldCoverage20261105 {
  return { ...record, id: String(record.id) }
}

function toQaComprehensiveFieldCoverage20261105sListResult(result: BackendQaComprehensiveFieldCoverage20261105sListResult): QaComprehensiveFieldCoverage20261105sListResult {
  const total = Number(result.pagination?.total_records ?? result.data.length)
  return {
    data: result.data.map(toQaComprehensiveFieldCoverage20261105),
    total: Number.isFinite(total) ? total : result.data.length,
  }
}

class QaComprehensiveFieldCoverage20261105sApi extends BaseService {
  // toBackendListQuery maps this app's internal camelCase list params (page/pageSize/sortBy/
  // sortDirection) to the backend's real query contract (page/limit/sort_by/sort_order); any
  // other params (status, include_approval, ...) pass through unchanged via `extra`.
  async list(params: QaComprehensiveFieldCoverage20261105sListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendQaComprehensiveFieldCoverage20261105sListResult>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105s, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toQaComprehensiveFieldCoverage20261105sListResult(result)
  }

  // Flat, active-only list for populating dropdowns elsewhere (not used by this module's own
  // list page — that's ListParams-driven pagination via list() above). Infrastructure only until
  // another module needs this one as a reference-data source; see the generator README.
  async activeList(params: QaComprehensiveFieldCoverage20261105sListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendQaComprehensiveFieldCoverage20261105sListResult>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105sActiveList, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toQaComprehensiveFieldCoverage20261105sListResult(result)
  }

  async getById(id: string) {
    return toQaComprehensiveFieldCoverage20261105(await this.get<BackendQaComprehensiveFieldCoverage20261105Record>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105(id)))
  }

  async create(input: CreateQaComprehensiveFieldCoverage20261105Input) {
    return toQaComprehensiveFieldCoverage20261105(await this.post<BackendQaComprehensiveFieldCoverage20261105Record>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105s, input))
  }

  async update(input: UpdateQaComprehensiveFieldCoverage20261105Input) {
    const { id, ...rest } = input
    return toQaComprehensiveFieldCoverage20261105(await this.put<BackendQaComprehensiveFieldCoverage20261105Record>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105(id), rest))
  }

  remove(id: string) {
    return this.delete<void>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105(id))
  }

  // Binary template download (CSV/Excel), NOT encrypted — unlike every other response in this
  // app, this one is a raw file, so it bypasses BaseService the same way exportExcel() does.
  async downloadImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    const response = await api.get<Blob>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105sImport, {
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
    return this.post<ImportSummary>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105sImport, body, {
      headers: { 'Content-Type': undefined },
    })
  }

  // Bypasses BaseService: request() always does response.data.data, which would break on a
  // binary body — same pattern as role-permissions/api/rolePermissionsApi.ts's exportExcel. The
  // blob still flows through the shared request/response interceptors (query encryption etc.),
  // only the response itself is left alone.
  async exportExcel(params: QaComprehensiveFieldCoverage20261105sListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const response = await api.get<Blob>(API_ENDPOINTS.qaComprehensiveFieldCoverage20261105sExportExcel, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
      responseType: 'blob',
    })
    return response.data
  }
}

export const qaComprehensiveFieldCoverage20261105sApi = new QaComprehensiveFieldCoverage20261105sApi()
