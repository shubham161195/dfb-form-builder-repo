import type { VendorMasterStatus } from '@/features/vendor-masters/types'

export const VENDOR_MASTER_STATUS_OPTIONS: Array<{ value: VendorMasterStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getVendorMasterStatusLabel(value: VendorMasterStatus) {
  return VENDOR_MASTER_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

