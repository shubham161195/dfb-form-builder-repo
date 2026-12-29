import type { PricePlansListParams } from '@/features/price-plans/types'

export const pricePlansKeys = {
  all: ['pricePlans'] as const,
  lists: () => [...pricePlansKeys.all, 'list'] as const,
  list: (params: PricePlansListParams) => [...pricePlansKeys.lists(), params] as const,
  activeLists: () => [...pricePlansKeys.all, 'active-list'] as const,
  activeList: (params: PricePlansListParams) => [...pricePlansKeys.activeLists(), params] as const,
  details: () => [...pricePlansKeys.all, 'detail'] as const,
  detail: (id: string) => [...pricePlansKeys.details(), id] as const,
}
