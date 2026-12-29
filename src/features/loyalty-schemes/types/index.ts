import type { SortDirection } from '@/types'

export type LoyaltySchemeStatus = 'active' | 'inactive'

export interface LoyaltyScheme {
  id: string
  customer_name: string
  status: LoyaltySchemeStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see LoyaltySchemeFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateLoyaltySchemeInput = Record<string, unknown>

export type UpdateLoyaltySchemeInput = Record<string, unknown> & { id: string }

export type LoyaltySchemesSortField = 'customer_name' | 'status' | 'created_at'

export interface LoyaltySchemesListParams {
  page: number
  pageSize: number
  search?: string
  status?: LoyaltySchemeStatus
  sortBy?: LoyaltySchemesSortField
  sortDirection?: SortDirection
}

export interface LoyaltySchemesListResult {
  data: LoyaltyScheme[]
  total: number
}
