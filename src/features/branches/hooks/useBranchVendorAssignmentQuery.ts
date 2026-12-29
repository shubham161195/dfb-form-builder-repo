import { useQuery } from '@tanstack/react-query'
import { branchVendorAssignmentService } from '@/features/branches/api/branchVendorAssignmentApi'
import { branchVendorAssignmentKeys } from '@/features/branches/hooks/branchVendorAssignmentKeys'

// A generous `limit` stands in for "all of this branch's links in one page" — the API paginates
// per section, but a branch's own link count is expected to stay small; revisit with real
// pagination in the UI if that assumption stops holding (same posture as vendor-masters' own
// useVendorAssignmentQuery).
export function useBranchVendorAssignmentQuery(branchId: string | undefined) {
  const numericBranchId = branchId ? Number(branchId) : undefined

  return useQuery({
    queryKey: branchVendorAssignmentKeys.list({ branch_id: numericBranchId, limit: 200 }),
    queryFn: () => branchVendorAssignmentService.list({ branch_id: numericBranchId, limit: 200 }),
    enabled: numericBranchId !== undefined,
  })
}
