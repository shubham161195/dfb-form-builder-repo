import type { SortDirection } from '@/types'

export type ShiftRosterStatus = 'active' | 'inactive'

export interface ShiftRoster {
  id: string
  staff_name: string
  status: ShiftRosterStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see ShiftRosterFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateShiftRosterInput = Record<string, unknown>

export type UpdateShiftRosterInput = Record<string, unknown> & { id: string }

export type ShiftRostersSortField = 'staff_name' | 'status' | 'created_at'

export interface ShiftRostersListParams {
  page: number
  pageSize: number
  search?: string
  status?: ShiftRosterStatus
  sortBy?: ShiftRostersSortField
  sortDirection?: SortDirection
}

export interface ShiftRostersListResult {
  data: ShiftRoster[]
  total: number
}
