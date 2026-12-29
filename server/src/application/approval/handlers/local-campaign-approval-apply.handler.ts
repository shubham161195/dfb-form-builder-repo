
import { Prisma } from '@prisma/client';
import { LocalCampaignStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

function isMissingRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}



type LocalCampaignApprovalPayload = {

  offerName?: string;

  offerType?: string;

  storeName?: string;

  startDate?: string;

  endDate?: string;

  status?: string;
};

function normalizeStatus(status?: string): LocalCampaignStatus {
  return status?.toLowerCase() === 'inactive' ? LocalCampaignStatus.INACTIVE : LocalCampaignStatus.ACTIVE;
}

/**
 * Applies approved LocalCampaign mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class LocalCampaignApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.LOCAL_CAMPAIGN;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('LocalCampaign approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): LocalCampaignApprovalPayload {
    return {

      offerName: (data.offer_name as string | undefined) ?? (data.offerName as string | undefined),

      offerType: (data.offer_type as string | undefined) ?? (data.offerType as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

      endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.offerName) || isMissingRequiredValue(payload.offerType) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate)) {
      throw new ApprovalError('LocalCampaign create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.localCampaign.update({
        where: { id: ctx.entityId },
        data: {


          offerName: payload.offerName!,



          offerType: payload.offerType!,



          storeName: payload.storeName!,



          startDate: payload.startDate!,



          endDate: payload.endDate!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.localCampaign.create({
      data: {


        offerName: payload.offerName!,



        offerType: payload.offerType!,



        storeName: payload.storeName!,



        startDate: payload.startDate!,



        endDate: payload.endDate!,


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
      throw new ApprovalError('LocalCampaign update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.LocalCampaignUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.offerName !== undefined) {

      updateData.offerName = payload.offerName;

    }

    if (payload.offerType !== undefined) {

      updateData.offerType = payload.offerType;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.startDate !== undefined) {

      updateData.startDate = payload.startDate;

    }

    if (payload.endDate !== undefined) {

      updateData.endDate = payload.endDate;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.localCampaign.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('LocalCampaign delete approval requires entityId');
    }

    await tx.localCampaign.update({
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

export default new LocalCampaignApprovalApplyHandler();
