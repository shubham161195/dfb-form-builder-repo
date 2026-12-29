import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { vendorMasterService } from '@/features/vendor-masters/services/vendorMasterService'
import { vendorMastersKeys } from '@/features/vendor-masters/hooks/vendorMastersKeys'
import type { VendorMastersListParams } from '@/features/vendor-masters/types'

export function useVendorMastersQuery(params: VendorMastersListParams) {
  return useQuery({
    queryKey: vendorMastersKeys.list(params),
    queryFn: () => vendorMasterService.list(params),
    placeholderData: keepPreviousData,
  })
}
