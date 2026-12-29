/**
 * Approval Engine Constants
 *
 * Approval enums live in `@application/approval/approval.enums` and are
 * re-exported here so existing `@application/constants` imports keep working.
 */

export {
  ApprovalAction,
  ApprovalRequestStatus,
  ApprovalStepStatus,
  ApprovalMode,
  ApproverType,
  ApprovalEntityType,
  ApprovalAuditEvent,
  APPROVAL_STORAGE_STRATEGY,
  RecordApprovalStatus,
} from '@application/approval/approval.enums';
