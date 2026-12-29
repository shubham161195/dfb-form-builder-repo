import type { BosStoreStatus } from '@/features/bos-stores/types'

export const BOS_STORE_STATUS_OPTIONS: Array<{ value: BosStoreStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getBosStoreStatusLabel(value: BosStoreStatus) {
  return BOS_STORE_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

