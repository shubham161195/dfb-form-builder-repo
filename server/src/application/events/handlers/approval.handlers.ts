import { logger } from '@config/logger';
import { AppEvent } from '@events/event-types';
import appEvents from '@events/event-emitter';

export function registerApprovalEventHandlers(): void {
  appEvents.on(AppEvent.APPROVAL_SUBMITTED, (payload) => {
    logger.info(
      {
        approvalRequestId: payload.approvalRequestId,
        requestNo: payload.requestNo,
        entityType: payload.entityType,
      },
      'Approval request submitted — notify approvers (stub)'
    );
  });

  appEvents.on(AppEvent.APPROVAL_APPROVED, (payload) => {
    logger.info(
      {
        approvalRequestId: payload.approvalRequestId,
        entityType: payload.entityType,
        entityId: payload.entityId,
      },
      'Approval request approved — notify maker (stub)'
    );
  });

  appEvents.on(AppEvent.APPROVAL_REJECTED, (payload) => {
    logger.info(
      { approvalRequestId: payload.approvalRequestId, reason: payload.reason },
      'Approval request rejected — notify maker (stub)'
    );
  });
}
