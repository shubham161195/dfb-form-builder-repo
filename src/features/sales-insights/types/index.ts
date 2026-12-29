import type { SortDirection } from '@/types'

export type SalesInsightStatus = 'active' | 'inactive'

export interface SalesInsight {
  id: string
  report_name: string
  status: SalesInsightStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see SalesInsightFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateSalesInsightInput = Record<string, unknown>

export type UpdateSalesInsightInput = Record<string, unknown> & { id: string }

export type SalesInsightsSortField = 'report_name' | 'status' | 'created_at'

export interface SalesInsightsListParams {
  page: number
  pageSize: number
  search?: string
  status?: SalesInsightStatus
  sortBy?: SalesInsightsSortField
  sortDirection?: SortDirection
}

export interface SalesInsightsListResult {
  data: SalesInsight[]
  total: number
}
