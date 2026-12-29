
import { Prisma } from '@prisma/client';
import { StateStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

type StateApprovalPayload = {

  stateName?: string;

  stateCode?: string;

  gstStateCode?: string;

  status?: string;
};

function normalizeStatus(status?: string): StateStatus {
  return status?.toLowerCase() === 'inactive' ? StateStatus.INACTIVE : StateStatus.ACTIVE;
}

/**
 * Applies approved State mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class StateApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.STATE;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('State approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): StateApprovalPayload {
    return {

      stateName: (data.state_name as string | undefined) ?? (data.stateName as string | undefined),

      stateCode: (data.state_code as string | undefined) ?? (data.stateCode as string | undefined),

      gstStateCode: (data.gst_state_code as string | undefined) ?? (data.gstStateCode as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (!payload.stateName || !payload.stateCode || !payload.gstStateCode) {
      throw new ApprovalError('State create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.stateMaster.update({
        where: { id: ctx.entityId },
        data: {

          stateName: payload.stateName!,

          stateCode: payload.stateCode!.toUpperCase(),

          gstStateCode: payload.gstStateCode!.toUpperCase(),

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.stateMaster.create({
      data: {

        stateName: payload.stateName!,

        stateCode: payload.stateCode!.toUpperCase(),

        gstStateCode: payload.gstStateCode!.toUpperCase(),

        status: normalizeStatus(payload.status),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return record.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('State update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.StateMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.stateName !== undefined) {
      updateData.stateName = payload.stateName;
    }

    if (payload.stateCode !== undefined) {
      updateData.stateCode = payload.stateCode.toUpperCase();
    }

    if (payload.gstStateCode !== undefined) {
      updateData.gstStateCode = payload.gstStateCode.toUpperCase();
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.stateMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('State delete approval requires entityId');
    }

    await tx.stateMaster.update({
      where: { id: entityId },
      data: {
        ...softDeleteData(),
        ...clearPendingApprovalData(),
        updatedBy: ctx.actorId,
      },
    });

    return entityId;
  }
}

export default new StateApprovalApplyHandler();
