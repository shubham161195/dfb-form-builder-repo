import type { SortDirection } from '@/types'

export type PricePlanStatus = 'active' | 'inactive'

export interface PricePlan {
  id: string
  sku_name: string
  status: PricePlanStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see PricePlanFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreatePricePlanInput = Record<string, unknown>

export type UpdatePricePlanInput = Record<string, unknown> & { id: string }

export type PricePlansSortField = 'sku_name' | 'status' | 'created_at'

export interface PricePlansListParams {
  page: number
  pageSize: number
  search?: string
  status?: PricePlanStatus
  sortBy?: PricePlansSortField
  sortDirection?: SortDirection
}

export interface PricePlansListResult {
  data: PricePlan[]
  total: number
}
