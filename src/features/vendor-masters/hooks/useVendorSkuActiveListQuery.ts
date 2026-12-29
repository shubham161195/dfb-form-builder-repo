import { useQuery } from '@tanstack/react-query'
import { vendorAssignmentService } from '@/features/vendor-masters/api/vendorAssignmentApi'

/** A vendor's currently-active SKU links, pre-named — used to browse "what does this vendor
 * supply" (e.g. branches' vendor-assignment picker). */
export function useVendorSkuActiveListQuery(vendorId: number | undefined) {
  return useQuery({
    queryKey: ['vendorMasters', 'assign', 'sku-active-list', vendorId],
    queryFn: () => vendorAssignmentService.vendorSkuActiveList(vendorId as number),
    enabled: vendorId !== undefined,
  })
}
