import { useQuery } from '@tanstack/react-query'
import { vendorAssignmentService } from '@/features/vendor-masters/api/vendorAssignmentApi'
import { vendorAssignmentKeys } from '@/features/vendor-masters/hooks/vendorAssignmentKeys'

// Loads a single vendor's full current link set (SKUs + materials) to seed the manage-assignments
// screen — a generously large `limit` stands in for "all of this vendor's links in one page"
// since the API's GET is paginated per section but a vendor's own link count is expected to stay
// small; revisit with real pagination in the UI if that assumption stops holding.
export function useVendorAssignmentQuery(vendorId: string | undefined) {
  const numericVendorId = vendorId ? Number(vendorId) : undefined

  return useQuery({
    queryKey: vendorAssignmentKeys.list({ vendor_id: numericVendorId, limit: 200 }),
    queryFn: () => vendorAssignmentService.list({ vendor_id: numericVendorId, limit: 200 }),
    enabled: numericVendorId !== undefined,
  })
}
