import type { SortDirection } from '@/types'

export type ProductSkuStatus = 'active' | 'inactive'

export interface ProductSku {
  id: string
  sku_name: string
  status: ProductSkuStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see ProductSkuFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateProductSkuInput = Record<string, unknown>

export type UpdateProductSkuInput = Record<string, unknown> & { id: string }

export type ProductSkusSortField = 'sku_name' | 'status' | 'created_at'

export interface ProductSkusListParams {
  page: number
  pageSize: number
  search?: string
  status?: ProductSkuStatus
  sortBy?: ProductSkusSortField
  sortDirection?: SortDirection
}

export interface ProductSkusListResult {
  data: ProductSku[]
  total: number
}
