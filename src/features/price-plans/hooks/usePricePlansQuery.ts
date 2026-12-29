import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { pricePlanService } from '@/features/price-plans/services/pricePlanService'
import { pricePlansKeys } from '@/features/price-plans/hooks/pricePlansKeys'
import type { PricePlansListParams } from '@/features/price-plans/types'

export function usePricePlansQuery(params: PricePlansListParams) {
  return useQuery({
    queryKey: pricePlansKeys.list(params),
    queryFn: () => pricePlanService.list(params),
    placeholderData: keepPreviousData,
  })
}
