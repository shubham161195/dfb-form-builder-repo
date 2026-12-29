import type { StoreClusterStatus } from '@/features/store-clusters/types'

export const STORE_CLUSTER_STATUS_OPTIONS: Array<{ value: StoreClusterStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getStoreClusterStatusLabel(value: StoreClusterStatus) {
  return STORE_CLUSTER_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

