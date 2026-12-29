import { useQuery } from '@tanstack/react-query'
import { salesInsightService } from '@/features/sales-insights/services/salesInsightService'
import { salesInsightsKeys } from '@/features/sales-insights/hooks/salesInsightsKeys'

export function useSalesInsightQuery(id: string | undefined) {
  return useQuery({
    queryKey: salesInsightsKeys.detail(id ?? ''),
    queryFn: () => salesInsightService.getById(id as string),
    enabled: Boolean(id),
  })
}
