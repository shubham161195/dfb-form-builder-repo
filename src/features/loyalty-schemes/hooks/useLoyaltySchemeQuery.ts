import { useQuery } from '@tanstack/react-query'
import { loyaltySchemeService } from '@/features/loyalty-schemes/services/loyaltySchemeService'
import { loyaltySchemesKeys } from '@/features/loyalty-schemes/hooks/loyaltySchemesKeys'

export function useLoyaltySchemeQuery(id: string | undefined) {
  return useQuery({
    queryKey: loyaltySchemesKeys.detail(id ?? ''),
    queryFn: () => loyaltySchemeService.getById(id as string),
    enabled: Boolean(id),
  })
}
