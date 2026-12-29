import { useQuery } from '@tanstack/react-query'
import { vendorMasterService } from '@/features/vendor-masters/services/vendorMasterService'
import { vendorMastersKeys } from '@/features/vendor-masters/hooks/vendorMastersKeys'

export function useVendorMasterQuery(id: string | undefined) {
  return useQuery({
    queryKey: vendorMastersKeys.detail(id ?? ''),
    queryFn: () => vendorMasterService.getById(id as string),
    enabled: Boolean(id),
  })
}
