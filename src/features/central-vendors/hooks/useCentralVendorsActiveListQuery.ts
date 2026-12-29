import { useQuery } from '@tanstack/react-query'
import { centralVendorService } from '@/features/central-vendors/services/centralVendorService'
import { centralVendorsKeys } from '@/features/central-vendors/hooks/centralVendorsKeys'
import type { CentralVendorsListParams } from '@/features/central-vendors/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs centralVendors as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useCentralVendorsActiveListQuery(params: CentralVendorsListParams) {
  return useQuery({
    queryKey: centralVendorsKeys.activeList(params),
    queryFn: () => centralVendorService.activeList(params),
  })
}
