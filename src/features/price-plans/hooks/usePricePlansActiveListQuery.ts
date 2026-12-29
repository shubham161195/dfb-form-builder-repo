import { useQuery } from '@tanstack/react-query'
import { pricePlanService } from '@/features/price-plans/services/pricePlanService'
import { pricePlansKeys } from '@/features/price-plans/hooks/pricePlansKeys'
import type { PricePlansListParams } from '@/features/price-plans/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs pricePlans as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function usePricePlansActiveListQuery(params: PricePlansListParams) {
  return useQuery({
    queryKey: pricePlansKeys.activeList(params),
    queryFn: () => pricePlanService.activeList(params),
  })
}
