import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { salesInsightService } from '@/features/sales-insights/services/salesInsightService'
import { salesInsightsKeys } from '@/features/sales-insights/hooks/salesInsightsKeys'
import type { SalesInsightsListParams } from '@/features/sales-insights/types'

export function useSalesInsightsQuery(params: SalesInsightsListParams) {
  return useQuery({
    queryKey: salesInsightsKeys.list(params),
    queryFn: () => salesInsightService.list(params),
    placeholderData: keepPreviousData,
  })
}
