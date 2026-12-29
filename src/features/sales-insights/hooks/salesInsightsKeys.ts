import type { SalesInsightsListParams } from '@/features/sales-insights/types'

export const salesInsightsKeys = {
  all: ['salesInsights'] as const,
  lists: () => [...salesInsightsKeys.all, 'list'] as const,
  list: (params: SalesInsightsListParams) => [...salesInsightsKeys.lists(), params] as const,
  activeLists: () => [...salesInsightsKeys.all, 'active-list'] as const,
  activeList: (params: SalesInsightsListParams) => [...salesInsightsKeys.activeLists(), params] as const,
  details: () => [...salesInsightsKeys.all, 'detail'] as const,
  detail: (id: string) => [...salesInsightsKeys.details(), id] as const,
}
