import type { LoyaltySchemesListParams } from '@/features/loyalty-schemes/types'

export const loyaltySchemesKeys = {
  all: ['loyaltySchemes'] as const,
  lists: () => [...loyaltySchemesKeys.all, 'list'] as const,
  list: (params: LoyaltySchemesListParams) => [...loyaltySchemesKeys.lists(), params] as const,
  activeLists: () => [...loyaltySchemesKeys.all, 'active-list'] as const,
  activeList: (params: LoyaltySchemesListParams) => [...loyaltySchemesKeys.activeLists(), params] as const,
  details: () => [...loyaltySchemesKeys.all, 'detail'] as const,
  detail: (id: string) => [...loyaltySchemesKeys.details(), id] as const,
}
