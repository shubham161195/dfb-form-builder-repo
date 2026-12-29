import type { SortDirection } from '@/types'

export type DemoFormTestingStatus = 'active' | 'inactive'

export interface DemoFormTesting {
  id: string
  name: string
  status: DemoFormTestingStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see DemoFormTestingFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateDemoFormTestingInput = Record<string, unknown>

export type UpdateDemoFormTestingInput = Record<string, unknown> & { id: string }

export type DemoFormTestingsSortField = 'name' | 'status' | 'created_at'

export interface DemoFormTestingsListParams {
  page: number
  pageSize: number
  search?: string
  status?: DemoFormTestingStatus
  sortBy?: DemoFormTestingsSortField
  sortDirection?: SortDirection
}

export interface DemoFormTestingsListResult {
  data: DemoFormTesting[]
  total: number
}
