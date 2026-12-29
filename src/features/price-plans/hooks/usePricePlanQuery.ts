import { useQuery } from '@tanstack/react-query'
import { pricePlanService } from '@/features/price-plans/services/pricePlanService'
import { pricePlansKeys } from '@/features/price-plans/hooks/pricePlansKeys'

export function usePricePlanQuery(id: string | undefined) {
  return useQuery({
    queryKey: pricePlansKeys.detail(id ?? ''),
    queryFn: () => pricePlanService.getById(id as string),
    enabled: Boolean(id),
  })
}
