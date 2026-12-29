import type { SortDirection } from '@/types'

export type LocalCampaignStatus = 'active' | 'inactive'

export interface LocalCampaign {
  id: string
  offer_name: string
  status: LocalCampaignStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see LocalCampaignFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateLocalCampaignInput = Record<string, unknown>

export type UpdateLocalCampaignInput = Record<string, unknown> & { id: string }

export type LocalCampaignsSortField = 'offer_name' | 'status' | 'created_at'

export interface LocalCampaignsListParams {
  page: number
  pageSize: number
  search?: string
  status?: LocalCampaignStatus
  sortBy?: LocalCampaignsSortField
  sortDirection?: SortDirection
}

export interface LocalCampaignsListResult {
  data: LocalCampaign[]
  total: number
}
