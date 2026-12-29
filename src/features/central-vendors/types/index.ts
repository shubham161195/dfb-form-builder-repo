import type { SortDirection } from '@/types'

export type CentralVendorStatus = 'active' | 'inactive'

export interface CentralVendor {
  id: string
  vendor_name: string
  status: CentralVendorStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see CentralVendorFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateCentralVendorInput = Record<string, unknown>

export type UpdateCentralVendorInput = Record<string, unknown> & { id: string }

export type CentralVendorsSortField = 'vendor_name' | 'status' | 'created_at'

export interface CentralVendorsListParams {
  page: number
  pageSize: number
  search?: string
  status?: CentralVendorStatus
  sortBy?: CentralVendorsSortField
  sortDirection?: SortDirection
}

export interface CentralVendorsListResult {
  data: CentralVendor[]
  total: number
}
