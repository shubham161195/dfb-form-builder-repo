import type { ProductSkusListParams } from '@/features/product-skus/types'

export const productSkusKeys = {
  all: ['productSkus'] as const,
  lists: () => [...productSkusKeys.all, 'list'] as const,
  list: (params: ProductSkusListParams) => [...productSkusKeys.lists(), params] as const,
  activeLists: () => [...productSkusKeys.all, 'active-list'] as const,
  activeList: (params: ProductSkusListParams) => [...productSkusKeys.activeLists(), params] as const,
  details: () => [...productSkusKeys.all, 'detail'] as const,
  detail: (id: string) => [...productSkusKeys.details(), id] as const,
}
