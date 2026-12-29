
import { Prisma } from '@prisma/client';
import { ShiftMasterStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

type ShiftMasterApprovalPayload = {

  name?: string;

  starTime?: number;

  endTime?: number;

  branchId?: number | null;

  status?: string;
};

function normalizeStatus(status?: string): ShiftMasterStatus {
  return status?.toLowerCase() === 'inactive' ? ShiftMasterStatus.INACTIVE : ShiftMasterStatus.ACTIVE;
}

/**
 * Applies approved ShiftMaster mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class ShiftMasterApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.SHIFT_MASTER;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('ShiftMaster approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): ShiftMasterApprovalPayload {
    return {

      name: data.name as string | undefined,

      starTime: (data.star_time as number | undefined) ?? (data.starTime as number | undefined),

      endTime: (data.end_time as number | undefined) ?? (data.endTime as number | undefined),

      branchId:
        (data.branch_id as number | null | undefined) ??
        (data.branchId as number | null | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (!payload.name || !payload.starTime || !payload.endTime) {
      throw new ApprovalError('ShiftMaster create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.shiftMaster.update({
        where: { id: ctx.entityId },
        data: {

          name: payload.name!,

          starTime: payload.starTime!,

          endTime: payload.endTime!,

          branchId: payload.branchId ?? null,

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.shiftMaster.create({
      data: {

        name: payload.name!,

        starTime: payload.starTime!,

        endTime: payload.endTime!,

        branchId: payload.branchId ?? null,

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
      throw new ApprovalError('ShiftMaster update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.ShiftMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.name !== undefined) {
      updateData.name = payload.name;
    }

    if (payload.starTime !== undefined) {
      updateData.starTime = payload.starTime;
    }

    if (payload.endTime !== undefined) {
      updateData.endTime = payload.endTime;
    }

    if (payload.branchId !== undefined) {
      updateData.branchId = payload.branchId;
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.shiftMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('ShiftMaster delete approval requires entityId');
    }

    await tx.shiftMaster.update({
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

export default new ShiftMasterApprovalApplyHandler();
