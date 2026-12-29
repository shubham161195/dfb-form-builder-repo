import type { StoreClustersListParams } from '@/features/store-clusters/types'

export const storeClustersKeys = {
  all: ['storeClusters'] as const,
  lists: () => [...storeClustersKeys.all, 'list'] as const,
  list: (params: StoreClustersListParams) => [...storeClustersKeys.lists(), params] as const,
  activeLists: () => [...storeClustersKeys.all, 'active-list'] as const,
  activeList: (params: StoreClustersListParams) => [...storeClustersKeys.activeLists(), params] as const,
  details: () => [...storeClustersKeys.all, 'detail'] as const,
  detail: (id: string) => [...storeClustersKeys.details(), id] as const,
}
