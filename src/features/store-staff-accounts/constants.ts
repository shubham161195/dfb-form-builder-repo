import type { StoreStaffAccountStatus } from '@/features/store-staff-accounts/types'

export const STORE_STAFF_ACCOUNT_STATUS_OPTIONS: Array<{ value: StoreStaffAccountStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getStoreStaffAccountStatusLabel(value: StoreStaffAccountStatus) {
  return STORE_STAFF_ACCOUNT_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

