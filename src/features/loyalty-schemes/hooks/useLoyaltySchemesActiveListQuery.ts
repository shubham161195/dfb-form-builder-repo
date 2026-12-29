import { useQuery } from '@tanstack/react-query'
import { loyaltySchemeService } from '@/features/loyalty-schemes/services/loyaltySchemeService'
import { loyaltySchemesKeys } from '@/features/loyalty-schemes/hooks/loyaltySchemesKeys'
import type { LoyaltySchemesListParams } from '@/features/loyalty-schemes/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs loyaltySchemes as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useLoyaltySchemesActiveListQuery(params: LoyaltySchemesListParams) {
  return useQuery({
    queryKey: loyaltySchemesKeys.activeList(params),
    queryFn: () => loyaltySchemeService.activeList(params),
  })
}
