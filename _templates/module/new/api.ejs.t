---
to: src/features/<%= folder %>/api/<%= pluralCamel %>Api.ts
---
import { BaseService } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { toBackendListQuery } from '@/lib/api/listQuery'
<%_ if (hasAddEdit) { _%>
import type { ImportSummary } from '@/types'
<%_ } _%>
import type {
  <%= singular %>,
<%_ if (hasAddEdit) { _%>
  Create<%= singular %>Input,
  Update<%= singular %>Input,
<%_ } _%>
  <%= plural %>ListParams,
  <%= plural %>ListResult,
} from '@/features/<%= folder %>/types'

type Backend<%= singular %>Record = Omit<<%= singular %>, 'id'> & { id: number | string }

type Backend<%= plural %>ListResult = {
  data: Backend<%= singular %>Record[]
  pagination?: { total_records?: number | string }
}

function to<%= singular %>(record: Backend<%= singular %>Record): <%= singular %> {
  return { ...record, id: String(record.id) }
}

function to<%= plural %>ListResult(result: Backend<%= plural %>ListResult): <%= plural %>ListResult {
  const total = Number(result.pagination?.total_records ?? result.data.length)
  return {
    data: result.data.map(to<%= singular %>),
    total: Number.isFinite(total) ? total : result.data.length,
  }
}

class <%= plural %>Api extends BaseService {
  // toBackendListQuery maps this app's internal camelCase list params (page/pageSize/sortBy/
  // sortDirection) to the backend's real query contract (page/limit/sort_by/sort_order); any
  // other params (status, include_approval, ...) pass through unchanged via `extra`.
  async list(params: <%= plural %>ListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<Backend<%= plural %>ListResult>(API_ENDPOINTS.<%= pluralCamel %>, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return to<%= plural %>ListResult(result)
  }

  // Flat, active-only list for populating dropdowns elsewhere (not used by this module's own
  // list page — that's ListParams-driven pagination via list() above). Infrastructure only until
  // another module needs this one as a reference-data source; see the generator README.
  async activeList(params: <%= plural %>ListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<Backend<%= plural %>ListResult>(API_ENDPOINTS.<%= pluralCamel %>ActiveList, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return to<%= plural %>ListResult(result)
  }

<%_ if (hasAddEdit) { _%>
  async getById(id: string) {
    return to<%= singular %>(await this.get<Backend<%= singular %>Record>(API_ENDPOINTS.<%= singularCamel %>(id)))
  }

  async create(input: Create<%= singular %>Input) {
    return to<%= singular %>(await this.post<Backend<%= singular %>Record>(API_ENDPOINTS.<%= pluralCamel %>, input))
  }

  async update(input: Update<%= singular %>Input) {
    const { id, ...rest } = input
    return to<%= singular %>(await this.put<Backend<%= singular %>Record>(API_ENDPOINTS.<%= singularCamel %>(id), rest))
  }

  remove(id: string) {
    return this.delete<void>(API_ENDPOINTS.<%= singularCamel %>(id))
  }

  // Binary template download (CSV/Excel), NOT encrypted — unlike every other response in this
  // app, this one is a raw file, so it bypasses BaseService the same way exportExcel() does.
  async downloadImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    const response = await api.get<Blob>(API_ENDPOINTS.<%= pluralCamel %>Import, {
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
    return this.post<ImportSummary>(API_ENDPOINTS.<%= pluralCamel %>Import, body, {
      headers: { 'Content-Type': undefined },
    })
  }

<%_ } _%>
<%_ if (hasApprovals) { _%>
  // The body must always be a real object, not omitted — BaseService only encrypts into
  // request_data when a body is actually passed (see apiClient.ts's encryptRequestConfig), and
  // the backend expects request_data on this endpoint regardless. `comment` defaults to a fixed
  // string rather than being left empty for the same reason.
  approve(requestId: number | string, comment?: string) {
    return this.post<void>(API_ENDPOINTS.<%= pluralCamel %>ApprovalApprove(requestId), {
      comment: comment?.trim() || 'Approved',
    })
  }

  // Wire field is `reason`, not `comment` — matches this endpoint's documented request body,
  // distinct from approve()'s `comment` above.
  reject(requestId: number | string, comment?: string) {
    return this.post<void>(API_ENDPOINTS.<%= pluralCamel %>ApprovalReject(requestId), {
      reason: comment?.trim() || undefined,
    })
  }

<%_ } _%>
  // Bypasses BaseService: request() always does response.data.data, which would break on a
  // binary body — same pattern as role-permissions/api/rolePermissionsApi.ts's exportExcel. The
  // blob still flows through the shared request/response interceptors (query encryption etc.),
  // only the response itself is left alone.
  async exportExcel(params: <%= plural %>ListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const response = await api.get<Blob>(API_ENDPOINTS.<%= pluralCamel %>ExportExcel, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
      responseType: 'blob',
    })
    return response.data
  }
}

export const <%= pluralCamel %>Api = new <%= plural %>Api()
