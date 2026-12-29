import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  approvalService,
} from '@/features/approvals/services/approvalService'
import type { ApprovalResource } from '@/features/approvals/api/approvalsApi'
import { notificationService } from '@/services/notificationService'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

/**
 * Approve a pending request for a specific module.
 * Calls `POST /{resource}/approvals/:id/approve` (e.g. resource `"users"`).
 */
export function useApproveRequestMutation(resource: ApprovalResource) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (requestId: number | string) =>
      approvalService.approve({ resource, requestId }),
    onSuccess: () => {
      void queryClient.invalidateQueries()
      notificationService.success('Request approved successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to approve request'))
    },
  })
}

/**
 * Reject a pending request for a specific module.
 * Calls `POST /{resource}/approvals/:id/reject` (e.g. resource `"menus"`).
 */
export function useRejectRequestMutation(resource: ApprovalResource) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { requestId: number | string; comment?: string }) =>
      approvalService.reject({ resource, requestId: input.requestId, comment: input.comment }),
    onSuccess: () => {
      void queryClient.invalidateQueries()
      notificationService.success('Request rejected successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to reject request'))
    },
  })
}
