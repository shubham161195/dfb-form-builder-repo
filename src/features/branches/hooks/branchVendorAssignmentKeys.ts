import type { BranchVendorAssignmentListParams } from '@/features/branches/types'

export const branchVendorAssignmentKeys = {
  all: ['branches', 'assign-vendor'] as const,
  lists: () => [...branchVendorAssignmentKeys.all, 'list'] as const,
  list: (params: BranchVendorAssignmentListParams) => [...branchVendorAssignmentKeys.lists(), params] as const,
}
