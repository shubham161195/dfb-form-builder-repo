import type { StoreDevicesListParams } from '@/features/store-devices/types'

export const storeDevicesKeys = {
  all: ['storeDevices'] as const,
  lists: () => [...storeDevicesKeys.all, 'list'] as const,
  list: (params: StoreDevicesListParams) => [...storeDevicesKeys.lists(), params] as const,
  activeLists: () => [...storeDevicesKeys.all, 'active-list'] as const,
  activeList: (params: StoreDevicesListParams) => [...storeDevicesKeys.activeLists(), params] as const,
  details: () => [...storeDevicesKeys.all, 'detail'] as const,
  detail: (id: string) => [...storeDevicesKeys.details(), id] as const,
}
