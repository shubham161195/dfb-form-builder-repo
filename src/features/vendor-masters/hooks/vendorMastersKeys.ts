import type { VendorMastersListParams } from '@/features/vendor-masters/types'

export const vendorMastersKeys = {
  all: ['vendorMasters'] as const,
  lists: () => [...vendorMastersKeys.all, 'list'] as const,
  list: (params: VendorMastersListParams) => [...vendorMastersKeys.lists(), params] as const,
  activeLists: () => [...vendorMastersKeys.all, 'active-list'] as const,
  activeList: (params: VendorMastersListParams) => [...vendorMastersKeys.activeLists(), params] as const,
  details: () => [...vendorMastersKeys.all, 'detail'] as const,
  detail: (id: string) => [...vendorMastersKeys.details(), id] as const,
}
