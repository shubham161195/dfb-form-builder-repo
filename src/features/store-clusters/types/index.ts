import type { SortDirection } from '@/types'

export type StoreClusterStatus = 'active' | 'inactive'

export interface StoreCluster {
  id: string
  cluster_name: string
  status: StoreClusterStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see StoreClusterFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateStoreClusterInput = Record<string, unknown>

export type UpdateStoreClusterInput = Record<string, unknown> & { id: string }

export type StoreClustersSortField = 'cluster_name' | 'status' | 'created_at'

export interface StoreClustersListParams {
  page: number
  pageSize: number
  search?: string
  status?: StoreClusterStatus
  sortBy?: StoreClustersSortField
  sortDirection?: SortDirection
}

export interface StoreClustersListResult {
  data: StoreCluster[]
  total: number
}
