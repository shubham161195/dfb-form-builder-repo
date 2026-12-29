import type { SortDirection } from '@/types'

export type StoreMasterStatus = 'active' | 'inactive'

export interface StoreMaster {
  id: string
  store_type: string
  status: StoreMasterStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see StoreMasterFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateStoreMasterInput = Record<string, unknown>

export type UpdateStoreMasterInput = Record<string, unknown> & { id: string }

export type StoreMastersSortField = 'store_type' | 'status' | 'created_at'

export interface StoreMastersListParams {
  page: number
  pageSize: number
  search?: string
  status?: StoreMasterStatus
  sortBy?: StoreMastersSortField
  sortDirection?: SortDirection
}

export interface StoreMastersListResult {
  data: StoreMaster[]
  total: number
}
