import type { SortDirection } from '@/types'

export type QaComprehensiveFieldCoverage20261105Status = 'active' | 'inactive'

export interface QaComprehensiveFieldCoverage20261105 {
  id: string
  state: string
  status: QaComprehensiveFieldCoverage20261105Status
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see QaComprehensiveFieldCoverage20261105FormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateQaComprehensiveFieldCoverage20261105Input = Record<string, unknown>

export type UpdateQaComprehensiveFieldCoverage20261105Input = Record<string, unknown> & { id: string }

export type QaComprehensiveFieldCoverage20261105sSortField = 'state' | 'status' | 'created_at'

export interface QaComprehensiveFieldCoverage20261105sListParams {
  page: number
  pageSize: number
  search?: string
  status?: QaComprehensiveFieldCoverage20261105Status
  sortBy?: QaComprehensiveFieldCoverage20261105sSortField
  sortDirection?: SortDirection
}

export interface QaComprehensiveFieldCoverage20261105sListResult {
  data: QaComprehensiveFieldCoverage20261105[]
  total: number
}
