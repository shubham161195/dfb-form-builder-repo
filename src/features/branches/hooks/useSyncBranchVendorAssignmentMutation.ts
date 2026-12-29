import { useMutation, useQueryClient } from '@tanstack/react-query'
import { branchVendorAssignmentService } from '@/features/branches/api/branchVendorAssignmentApi'
import { branchVendorAssignmentKeys } from '@/features/branches/hooks/branchVendorAssignmentKeys'
import { notificationService } from '@/services/notificationService'
import type { BranchVendorAssignmentRequest } from '@/features/branches/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

// No success toast here — BranchVendorAssignmentPage.tsx may call this alongside
// useRemoveBranchVendorAssignmentMutation in a single Save and issues one combined toast once
// both settle, rather than risking two separate toasts for one user action.
export function useSyncBranchVendorAssignmentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: BranchVendorAssignmentRequest) => branchVendorAssignmentService.sync(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: branchVendorAssignmentKeys.all })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to update branch vendor assignments'))
    },
  })
}
