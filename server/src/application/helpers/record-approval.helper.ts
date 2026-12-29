/**
 * Record Approval Helpers
 * Filters for hybrid maker-checker rows stored in Postgres entity tables.
 */

import {
  ApprovalAction,
  ApprovalRequestStatus,
  RecordApprovalStatus,
} from '@application/constants';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { withNotDeleted } from '@repositories/soft-delete.helper';

/** Exclude soft-deleted rows and only return approved records (default list views). */
export function withApprovedOnly<T extends Record<string, unknown>>(
  where: T = {} as T
): T & { deletedAt: null; recordApprovalStatus: RecordApprovalStatus.APPROVED } {
  return {
    ...withNotDeleted(where),
    recordApprovalStatus: RecordApprovalStatus.APPROVED,
  };
}

/** Exclude soft-deleted rows; include approved, pending, and rejected approval records. */
export function withApprovedOrPending<T extends Record<string, unknown>>(
  where: T = {} as T
): T & {
  deletedAt: null;
  recordApprovalStatus: {
    in: [
      RecordApprovalStatus.APPROVED,
      RecordApprovalStatus.PENDING,
      RecordApprovalStatus.REJECTED,
    ];
  };
} {
  return {
    ...withNotDeleted(where),
    recordApprovalStatus: {
      in: [
        RecordApprovalStatus.APPROVED,
        RecordApprovalStatus.PENDING,
        RecordApprovalStatus.REJECTED,
      ],
    },
  };
}

/** Clear pending request link after approve/reject/cancel. */
export function clearPendingApprovalData(): {
  pendingRequestId: null;
} {
  return {
    pendingRequestId: null,
  };
}

/** Resolve list/display record_approval_status from hybrid storage + workflow overlay. */
export function resolveRecordApprovalStatus(
  recordApprovalStatus: RecordApprovalStatus | string,
  options?: {
    approvalRequest?: PendingApprovalRowSource | null;
    isOperationallyActive?: boolean;
  }
): string {
  const approvalRequest = options?.approvalRequest;
  const isOperationallyActive = options?.isOperationallyActive ?? false;

  if (recordApprovalStatus === RecordApprovalStatus.APPROVED) {
    return RecordApprovalStatus.APPROVED;
  }

  if (approvalRequest?.status === ApprovalRequestStatus.REJECTED) {
    if (approvalRequest.action === ApprovalAction.UPDATE) {
      return RecordApprovalStatus.APPROVED;
    }
    return RecordApprovalStatus.REJECTED;
  }

  if (
    recordApprovalStatus === RecordApprovalStatus.REJECTED &&
    isOperationallyActive
  ) {
    return RecordApprovalStatus.APPROVED;
  }

  return recordApprovalStatus;
}
