import { useMutation, useQueryClient } from '@tanstack/react-query'
import { vendorAssignmentService } from '@/features/vendor-masters/api/vendorAssignmentApi'
import { vendorAssignmentKeys } from '@/features/vendor-masters/hooks/vendorAssignmentKeys'
import { notificationService } from '@/services/notificationService'
import type { VendorAssignmentRequest } from '@/features/vendor-masters/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

// PUT /vendor-masters/assign replaces, per included vendor, the full SKU/material link set —
// maker-checker means the result is either applied immediately or submitted for approval, and
// the exact response shape for telling those apart isn't pinned down by the API spec, so this
// reads `request_id`/`status` defensively (see VendorAssignmentSyncResult) rather than assuming
// a fixed contract.
export function useSyncVendorAssignmentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: VendorAssignmentRequest) => vendorAssignmentService.sync(input),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: vendorAssignmentKeys.all })
      const pending = Boolean(result?.request_id) || result?.status === 'PENDING'
      notificationService.success(pending ? 'Assignment change submitted for approval' : 'Vendor assignments updated')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to update vendor assignments'))
    },
  })
}
