
import { Prisma } from '@prisma/client';
import { RoOwnershipTypeStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

type RoOwnershipTypeApprovalPayload = {

  name?: string;

  status?: string;
};

function normalizeStatus(status?: string): RoOwnershipTypeStatus {
  return status?.toLowerCase() === 'inactive' ? RoOwnershipTypeStatus.INACTIVE : RoOwnershipTypeStatus.ACTIVE;
}

/**
 * Applies approved RoOwnershipType mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class RoOwnershipTypeApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.RO_OWNERSHIP_TYPE;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('RoOwnershipType approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): RoOwnershipTypeApprovalPayload {
    return {

      name: data.name as string | undefined,

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (!payload.name) {
      throw new ApprovalError('RoOwnershipType create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.roOwnershipType.update({
        where: { id: ctx.entityId },
        data: {

          name: payload.name!,

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.roOwnershipType.create({
      data: {

        name: payload.name!,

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
      throw new ApprovalError('RoOwnershipType update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.RoOwnershipTypeUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.name !== undefined) {
      updateData.name = payload.name;
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.roOwnershipType.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('RoOwnershipType delete approval requires entityId');
    }

    await tx.roOwnershipType.update({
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

export default new RoOwnershipTypeApprovalApplyHandler();
