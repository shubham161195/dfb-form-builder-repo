import type { StoreMasterStatus } from '@/features/store-masters/types'

export const STORE_MASTER_STATUS_OPTIONS: Array<{ value: StoreMasterStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getStoreMasterStatusLabel(value: StoreMasterStatus) {
  return STORE_MASTER_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

