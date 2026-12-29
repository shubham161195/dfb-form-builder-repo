import type { CentralVendorStatus } from '@/features/central-vendors/types'

export const CENTRAL_VENDOR_STATUS_OPTIONS: Array<{ value: CentralVendorStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getCentralVendorStatusLabel(value: CentralVendorStatus) {
  return CENTRAL_VENDOR_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

