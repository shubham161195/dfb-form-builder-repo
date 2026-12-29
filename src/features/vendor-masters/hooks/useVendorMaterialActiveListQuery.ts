import { useQuery } from '@tanstack/react-query'
import { vendorAssignmentService } from '@/features/vendor-masters/api/vendorAssignmentApi'

/** A vendor's currently-active material links, pre-named — used to browse "what does this
 * vendor supply" (e.g. branches' vendor-assignment picker). */
export function useVendorMaterialActiveListQuery(vendorId: number | undefined) {
  return useQuery({
    queryKey: ['vendorMasters', 'assign', 'material-active-list', vendorId],
    queryFn: () => vendorAssignmentService.vendorMaterialActiveList(vendorId as number),
    enabled: vendorId !== undefined,
  })
}
