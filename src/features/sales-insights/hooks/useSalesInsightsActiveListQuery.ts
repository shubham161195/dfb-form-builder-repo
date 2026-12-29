import { useQuery } from '@tanstack/react-query'
import { salesInsightService } from '@/features/sales-insights/services/salesInsightService'
import { salesInsightsKeys } from '@/features/sales-insights/hooks/salesInsightsKeys'
import type { SalesInsightsListParams } from '@/features/sales-insights/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs salesInsights as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useSalesInsightsActiveListQuery(params: SalesInsightsListParams) {
  return useQuery({
    queryKey: salesInsightsKeys.activeList(params),
    queryFn: () => salesInsightService.activeList(params),
  })
}
