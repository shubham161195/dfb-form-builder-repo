import type { StoreMastersListParams } from '@/features/store-masters/types'

export const storeMastersKeys = {
  all: ['storeMasters'] as const,
  lists: () => [...storeMastersKeys.all, 'list'] as const,
  list: (params: StoreMastersListParams) => [...storeMastersKeys.lists(), params] as const,
  activeLists: () => [...storeMastersKeys.all, 'active-list'] as const,
  activeList: (params: StoreMastersListParams) => [...storeMastersKeys.activeLists(), params] as const,
  details: () => [...storeMastersKeys.all, 'detail'] as const,
  detail: (id: string) => [...storeMastersKeys.details(), id] as const,
}
