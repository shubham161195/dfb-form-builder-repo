import { useMutation, useQueryClient } from '@tanstack/react-query'
import { branchVendorAssignmentService } from '@/features/branches/api/branchVendorAssignmentApi'
import { branchVendorAssignmentKeys } from '@/features/branches/hooks/branchVendorAssignmentKeys'
import { notificationService } from '@/services/notificationService'
import type { BranchVendorAssignmentRequest } from '@/features/branches/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

// No success toast — see useSyncBranchVendorAssignmentMutation.ts.
export function useRemoveBranchVendorAssignmentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: BranchVendorAssignmentRequest) => branchVendorAssignmentService.removeLinks(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: branchVendorAssignmentKeys.all })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to remove branch vendor assignments'))
    },
  })
}
