
import { Prisma } from '@prisma/client';
import { PricePlanStatus } from '@application/databases/prisma/sqlite-enums';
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



type PricePlanApprovalPayload = {

  skuName?: string;

  clusterName?: string;

  basePrice?: number;

  channel?: string;

  region?: string;

  storeName?: string;

  promoPrice?: number;

  startDate?: string;

  endDate?: string;

  status?: string;
};

function normalizeStatus(status?: string): PricePlanStatus {
  return status?.toLowerCase() === 'inactive' ? PricePlanStatus.INACTIVE : PricePlanStatus.ACTIVE;
}

/**
 * Applies approved PricePlan mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class PricePlanApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.PRICE_PLAN;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('PricePlan approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): PricePlanApprovalPayload {
    return {

      skuName: (data.sku_name as string | undefined) ?? (data.skuName as string | undefined),

      clusterName: (data.cluster_name as string | undefined) ?? (data.clusterName as string | undefined),

      basePrice: (data.base_price as number | undefined) ?? (data.basePrice as number | undefined),

      channel: data.channel as string | undefined,

      region: data.region as string | undefined,

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      promoPrice: (data.promo_price as number | undefined) ?? (data.promoPrice as number | undefined),

      startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

      endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.skuName) || isMissingRequiredValue(payload.clusterName) || isMissingRequiredValue(payload.basePrice) || isMissingRequiredValue(payload.channel) || isMissingRequiredValue(payload.region) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.promoPrice) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate)) {
      throw new ApprovalError('PricePlan create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.pricePlan.update({
        where: { id: ctx.entityId },
        data: {


          skuName: payload.skuName!,



          clusterName: payload.clusterName!,



          basePrice: payload.basePrice!,



          channel: payload.channel!,



          region: payload.region!,



          storeName: payload.storeName!,



          promoPrice: payload.promoPrice!,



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

    const record = await tx.pricePlan.create({
      data: {


        skuName: payload.skuName!,



        clusterName: payload.clusterName!,



        basePrice: payload.basePrice!,



        channel: payload.channel!,



        region: payload.region!,



        storeName: payload.storeName!,



        promoPrice: payload.promoPrice!,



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
      throw new ApprovalError('PricePlan update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.PricePlanUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.skuName !== undefined) {

      updateData.skuName = payload.skuName;

    }

    if (payload.clusterName !== undefined) {

      updateData.clusterName = payload.clusterName;

    }

    if (payload.basePrice !== undefined) {

      updateData.basePrice = payload.basePrice;

    }

    if (payload.channel !== undefined) {

      updateData.channel = payload.channel;

    }

    if (payload.region !== undefined) {

      updateData.region = payload.region;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.promoPrice !== undefined) {

      updateData.promoPrice = payload.promoPrice;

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

    await tx.pricePlan.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('PricePlan delete approval requires entityId');
    }

    await tx.pricePlan.update({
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

export default new PricePlanApprovalApplyHandler();
