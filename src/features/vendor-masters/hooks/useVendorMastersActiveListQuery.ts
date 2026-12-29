import { useQuery } from '@tanstack/react-query'
import { vendorMasterService } from '@/features/vendor-masters/services/vendorMasterService'
import { vendorMastersKeys } from '@/features/vendor-masters/hooks/vendorMastersKeys'
import type { VendorMastersListParams } from '@/features/vendor-masters/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs vendorMasters as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useVendorMastersActiveListQuery(params: VendorMastersListParams) {
  return useQuery({
    queryKey: vendorMastersKeys.activeList(params),
    queryFn: () => vendorMasterService.activeList(params),
  })
}
