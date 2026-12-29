import {
  approvalsApi,
  type ApproveApprovalInput,
  type RejectApprovalInput,
} from '@/features/approvals/api/approvalsApi'

export const approvalService = {
  approve: (input: ApproveApprovalInput) => approvalsApi.approve(input),
  reject: (input: RejectApprovalInput) => approvalsApi.reject(input),
}
