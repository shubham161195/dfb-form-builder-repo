
import { Prisma } from '@prisma/client';
import { DistrictStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

type DistrictApprovalPayload = {

  districtName?: string;

  stateId?: number | null;

  status?: string;
};

function normalizeStatus(status?: string): DistrictStatus {
  return status?.toLowerCase() === 'inactive' ? DistrictStatus.INACTIVE : DistrictStatus.ACTIVE;
}

/**
 * Applies approved District mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class DistrictApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.DISTRICT;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('District approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): DistrictApprovalPayload {
    return {

      districtName: (data.district_name as string | undefined) ?? (data.districtName as string | undefined),

      stateId:
        (data.state_id as number | null | undefined) ??
        (data.stateId as number | null | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (!payload.districtName) {
      throw new ApprovalError('District create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.districtMaster.update({
        where: { id: ctx.entityId },
        data: {

          districtName: payload.districtName!,

          stateId: payload.stateId ?? null,

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.districtMaster.create({
      data: {

        districtName: payload.districtName!,

        stateId: payload.stateId ?? null,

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
      throw new ApprovalError('District update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.DistrictMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.districtName !== undefined) {
      updateData.districtName = payload.districtName;
    }

    if (payload.stateId !== undefined) {
      updateData.stateId = payload.stateId;
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.districtMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('District delete approval requires entityId');
    }

    await tx.districtMaster.update({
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

export default new DistrictApprovalApplyHandler();
