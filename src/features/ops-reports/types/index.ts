import type { SortDirection } from '@/types'

export type OpsReportStatus = 'active' | 'inactive'

export interface OpsReport {
  id: string
  report_name: string
  status: OpsReportStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see OpsReportFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateOpsReportInput = Record<string, unknown>

export type UpdateOpsReportInput = Record<string, unknown> & { id: string }

export type OpsReportsSortField = 'report_name' | 'status' | 'created_at'

export interface OpsReportsListParams {
  page: number
  pageSize: number
  search?: string
  status?: OpsReportStatus
  sortBy?: OpsReportsSortField
  sortDirection?: SortDirection
}

export interface OpsReportsListResult {
  data: OpsReport[]
  total: number
}
