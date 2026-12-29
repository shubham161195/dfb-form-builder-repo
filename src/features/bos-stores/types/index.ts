import type { SortDirection } from '@/types'

export type BosStoreStatus = 'active' | 'inactive'

export interface BosStore {
  id: string
  store_name: string
  status: BosStoreStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see BosStoreFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateBosStoreInput = Record<string, unknown>

export type UpdateBosStoreInput = Record<string, unknown> & { id: string }

export type BosStoresSortField = 'store_name' | 'status' | 'created_at'

export interface BosStoresListParams {
  page: number
  pageSize: number
  search?: string
  status?: BosStoreStatus
  sortBy?: BosStoresSortField
  sortDirection?: SortDirection
}

export interface BosStoresListResult {
  data: BosStore[]
  total: number
}
