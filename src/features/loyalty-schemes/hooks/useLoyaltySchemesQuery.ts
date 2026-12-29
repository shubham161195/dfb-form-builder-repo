import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { loyaltySchemeService } from '@/features/loyalty-schemes/services/loyaltySchemeService'
import { loyaltySchemesKeys } from '@/features/loyalty-schemes/hooks/loyaltySchemesKeys'
import type { LoyaltySchemesListParams } from '@/features/loyalty-schemes/types'

export function useLoyaltySchemesQuery(params: LoyaltySchemesListParams) {
  return useQuery({
    queryKey: loyaltySchemesKeys.list(params),
    queryFn: () => loyaltySchemeService.list(params),
    placeholderData: keepPreviousData,
  })
}
