import type { SortDirection } from '@/types'

export type StoreDeviceStatus = 'active' | 'inactive'

export interface StoreDevice {
  id: string
  device_type: string
  status: StoreDeviceStatus
  created_at: string
  updated_at: string
}

// The Add/Edit form's actual fields come from the API at runtime (see StoreDeviceFormModal.tsx)
// rather than from the fields collected at generation time, so the write-side payload shape
// isn't known here — it's whatever the fetched form schema produces.
export type CreateStoreDeviceInput = Record<string, unknown>

export type UpdateStoreDeviceInput = Record<string, unknown> & { id: string }

export type StoreDevicesSortField = 'device_type' | 'status' | 'created_at'

export interface StoreDevicesListParams {
  page: number
  pageSize: number
  search?: string
  status?: StoreDeviceStatus
  sortBy?: StoreDevicesSortField
  sortDirection?: SortDirection
}

export interface StoreDevicesListResult {
  data: StoreDevice[]
  total: number
}
