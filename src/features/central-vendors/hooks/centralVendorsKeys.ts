import type { CentralVendorsListParams } from '@/features/central-vendors/types'

export const centralVendorsKeys = {
  all: ['centralVendors'] as const,
  lists: () => [...centralVendorsKeys.all, 'list'] as const,
  list: (params: CentralVendorsListParams) => [...centralVendorsKeys.lists(), params] as const,
  activeLists: () => [...centralVendorsKeys.all, 'active-list'] as const,
  activeList: (params: CentralVendorsListParams) => [...centralVendorsKeys.activeLists(), params] as const,
  details: () => [...centralVendorsKeys.all, 'detail'] as const,
  detail: (id: string) => [...centralVendorsKeys.details(), id] as const,
}
