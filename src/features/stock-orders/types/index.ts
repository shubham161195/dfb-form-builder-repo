import type { SortDirection } from '@/types'

export type StockOrderStatus = 'active' | 'inactive'

export interface StockOrder {
  id: string
  order_id: string
  status: StockOrderStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see StockOrderFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateStockOrderInput = Record<string, unknown>

export type UpdateStockOrderInput = Record<string, unknown> & { id: string }

export type StockOrdersSortField = 'order_id' | 'status' | 'created_at'

export interface StockOrdersListParams {
  page: number
  pageSize: number
  search?: string
  status?: StockOrderStatus
  sortBy?: StockOrdersSortField
  sortDirection?: SortDirection
}

export interface StockOrdersListResult {
  data: StockOrder[]
  total: number
}
