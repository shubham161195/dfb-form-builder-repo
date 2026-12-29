import type { VendorAssignmentListParams } from '@/features/vendor-masters/types'

export const vendorAssignmentKeys = {
  all: ['vendorMasters', 'assign'] as const,
  lists: () => [...vendorAssignmentKeys.all, 'list'] as const,
  list: (params: VendorAssignmentListParams) => [...vendorAssignmentKeys.lists(), params] as const,
}
