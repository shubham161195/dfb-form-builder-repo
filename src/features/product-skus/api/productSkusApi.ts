import { BaseService } from '@/services/baseService'
import { api } from '@/services/apiClient'
import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { toBackendListQuery } from '@/lib/api/listQuery'
import type { ImportSummary } from '@/types'
import type {
  ProductSku,
  CreateProductSkuInput,
  UpdateProductSkuInput,
  ProductSkusListParams,
  ProductSkusListResult,
} from '@/features/product-skus/types'

type BackendProductSkuRecord = Omit<ProductSku, 'id'> & { id: number | string }

type BackendProductSkusListResult = {
  data: BackendProductSkuRecord[]
  pagination?: { total_records?: number | string }
}

function toProductSku(record: BackendProductSkuRecord): ProductSku {
  return { ...record, id: String(record.id) }
}

function toProductSkusListResult(result: BackendProductSkusListResult): ProductSkusListResult {
  const total = Number(result.pagination?.total_records ?? result.data.length)
  return {
    data: result.data.map(toProductSku),
    total: Number.isFinite(total) ? total : result.data.length,
  }
}

class ProductSkusApi extends BaseService {
  // toBackendListQuery maps this app's internal camelCase list params (page/pageSize/sortBy/
  // sortDirection) to the backend's real query contract (page/limit/sort_by/sort_order); any
  // other params (status, include_approval, ...) pass through unchanged via `extra`.
  async list(params: ProductSkusListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendProductSkusListResult>(API_ENDPOINTS.productSkus, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toProductSkusListResult(result)
  }

  // Flat, active-only list for populating dropdowns elsewhere (not used by this module's own
  // list page — that's ListParams-driven pagination via list() above). Infrastructure only until
  // another module needs this one as a reference-data source; see the generator README.
  async activeList(params: ProductSkusListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const result = await this.get<BackendProductSkusListResult>(API_ENDPOINTS.productSkusActiveList, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
    })
    return toProductSkusListResult(result)
  }

  async getById(id: string) {
    return toProductSku(await this.get<BackendProductSkuRecord>(API_ENDPOINTS.productSku(id)))
  }

  async create(input: CreateProductSkuInput) {
    return toProductSku(await this.post<BackendProductSkuRecord>(API_ENDPOINTS.productSkus, input))
  }

  async update(input: UpdateProductSkuInput) {
    const { id, ...rest } = input
    return toProductSku(await this.put<BackendProductSkuRecord>(API_ENDPOINTS.productSku(id), rest))
  }

  remove(id: string) {
    return this.delete<void>(API_ENDPOINTS.productSku(id))
  }

  // Binary template download (CSV/Excel), NOT encrypted — unlike every other response in this
  // app, this one is a raw file, so it bypasses BaseService the same way exportExcel() does.
  async downloadImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    const response = await api.get<Blob>(API_ENDPOINTS.productSkusImport, {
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
    return this.post<ImportSummary>(API_ENDPOINTS.productSkusImport, body, {
      headers: { 'Content-Type': undefined },
    })
  }

  // Bypasses BaseService: request() always does response.data.data, which would break on a
  // binary body — same pattern as role-permissions/api/rolePermissionsApi.ts's exportExcel. The
  // blob still flows through the shared request/response interceptors (query encryption etc.),
  // only the response itself is left alone.
  async exportExcel(params: ProductSkusListParams) {
    const { page, pageSize, search, sortBy, sortDirection, ...extra } = params
    const response = await api.get<Blob>(API_ENDPOINTS.productSkusExportExcel, {
      params: toBackendListQuery({ page, pageSize, search, sortBy, sortDirection }, extra),
      responseType: 'blob',
    })
    return response.data
  }
}

export const productSkusApi = new ProductSkusApi()
