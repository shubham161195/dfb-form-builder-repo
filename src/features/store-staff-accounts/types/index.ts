import type { SortDirection } from '@/types'

export type StoreStaffAccountStatus = 'active' | 'inactive'

export interface StoreStaffAccount {
  id: string
  staff_name: string
  status: StoreStaffAccountStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see StoreStaffAccountFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateStoreStaffAccountInput = Record<string, unknown>

export type UpdateStoreStaffAccountInput = Record<string, unknown> & { id: string }

export type StoreStaffAccountsSortField = 'staff_name' | 'status' | 'created_at'

export interface StoreStaffAccountsListParams {
  page: number
  pageSize: number
  search?: string
  status?: StoreStaffAccountStatus
  sortBy?: StoreStaffAccountsSortField
  sortDirection?: SortDirection
}

export interface StoreStaffAccountsListResult {
  data: StoreStaffAccount[]
  total: number
}
