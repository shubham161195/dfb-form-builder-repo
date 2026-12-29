import type { StoreDeviceStatus } from '@/features/store-devices/types'

export const STORE_DEVICE_STATUS_OPTIONS: Array<{ value: StoreDeviceStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getStoreDeviceStatusLabel(value: StoreDeviceStatus) {
  return STORE_DEVICE_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

