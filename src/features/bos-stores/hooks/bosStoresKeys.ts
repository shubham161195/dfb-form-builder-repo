import type { BosStoresListParams } from '@/features/bos-stores/types'

export const bosStoresKeys = {
  all: ['bosStores'] as const,
  lists: () => [...bosStoresKeys.all, 'list'] as const,
  list: (params: BosStoresListParams) => [...bosStoresKeys.lists(), params] as const,
  activeLists: () => [...bosStoresKeys.all, 'active-list'] as const,
  activeList: (params: BosStoresListParams) => [...bosStoresKeys.activeLists(), params] as const,
  details: () => [...bosStoresKeys.all, 'detail'] as const,
  detail: (id: string) => [...bosStoresKeys.details(), id] as const,
}
