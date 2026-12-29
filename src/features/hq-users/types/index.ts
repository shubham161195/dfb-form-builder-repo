import type { SortDirection } from '@/types'

export type HqUserStatus = 'active' | 'inactive'

export interface HqUser {
  id: string
  full_name: string
  status: HqUserStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see HqUserFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateHqUserInput = Record<string, unknown>

export type UpdateHqUserInput = Record<string, unknown> & { id: string }

export type HqUsersSortField = 'full_name' | 'status' | 'created_at'

export interface HqUsersListParams {
  page: number
  pageSize: number
  search?: string
  status?: HqUserStatus
  sortBy?: HqUsersSortField
  sortDirection?: SortDirection
}

export interface HqUsersListResult {
  data: HqUser[]
  total: number
}
