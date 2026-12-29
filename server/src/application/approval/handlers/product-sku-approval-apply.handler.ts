
import { Prisma } from '@prisma/client';
import { ProductSkuStatus } from '@application/databases/prisma/sqlite-enums';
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



type ProductSkuApprovalPayload = {

  skuName?: string;

  skuId?: string;

  category?: string;

  details?: string;

  startDate?: string;

  endDate?: string;

  sizeVariant?: string;

  recipeName?: string;

  basePrice?: number;

  storeAvailability?: string;

  status?: string;
};

function normalizeStatus(status?: string): ProductSkuStatus {
  return status?.toLowerCase() === 'inactive' ? ProductSkuStatus.INACTIVE : ProductSkuStatus.ACTIVE;
}

/**
 * Applies approved ProductSku mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class ProductSkuApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.PRODUCT_SKU;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('ProductSku approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): ProductSkuApprovalPayload {
    return {

      skuName: (data.sku_name as string | undefined) ?? (data.skuName as string | undefined),

      skuId: (data.sku_id as string | undefined) ?? (data.skuId as string | undefined),

      category: data.category as string | undefined,

      details: data.details as string | undefined,

      startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

      endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

      sizeVariant: (data.size_variant as string | undefined) ?? (data.sizeVariant as string | undefined),

      recipeName: (data.recipe_name as string | undefined) ?? (data.recipeName as string | undefined),

      basePrice: (data.base_price as number | undefined) ?? (data.basePrice as number | undefined),

      storeAvailability: (data.store_availability as string | undefined) ?? (data.storeAvailability as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.skuName) || isMissingRequiredValue(payload.skuId) || isMissingRequiredValue(payload.category) || isMissingRequiredValue(payload.details) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate) || isMissingRequiredValue(payload.sizeVariant) || isMissingRequiredValue(payload.recipeName) || isMissingRequiredValue(payload.basePrice) || isMissingRequiredValue(payload.storeAvailability)) {
      throw new ApprovalError('ProductSku create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.productSku.update({
        where: { id: ctx.entityId },
        data: {


          skuName: payload.skuName!,



          skuId: payload.skuId!,



          category: payload.category!,



          details: payload.details!,



          startDate: payload.startDate!,



          endDate: payload.endDate!,



          sizeVariant: payload.sizeVariant!,



          recipeName: payload.recipeName!,



          basePrice: payload.basePrice!,



          storeAvailability: payload.storeAvailability!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.productSku.create({
      data: {


        skuName: payload.skuName!,



        skuId: payload.skuId!,



        category: payload.category!,



        details: payload.details!,



        startDate: payload.startDate!,



        endDate: payload.endDate!,



        sizeVariant: payload.sizeVariant!,



        recipeName: payload.recipeName!,



        basePrice: payload.basePrice!,



        storeAvailability: payload.storeAvailability!,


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
      throw new ApprovalError('ProductSku update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.ProductSkuUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.skuName !== undefined) {

      updateData.skuName = payload.skuName;

    }

    if (payload.skuId !== undefined) {

      updateData.skuId = payload.skuId;

    }

    if (payload.category !== undefined) {

      updateData.category = payload.category;

    }

    if (payload.details !== undefined) {

      updateData.details = payload.details;

    }

    if (payload.startDate !== undefined) {

      updateData.startDate = payload.startDate;

    }

    if (payload.endDate !== undefined) {

      updateData.endDate = payload.endDate;

    }

    if (payload.sizeVariant !== undefined) {

      updateData.sizeVariant = payload.sizeVariant;

    }

    if (payload.recipeName !== undefined) {

      updateData.recipeName = payload.recipeName;

    }

    if (payload.basePrice !== undefined) {

      updateData.basePrice = payload.basePrice;

    }

    if (payload.storeAvailability !== undefined) {

      updateData.storeAvailability = payload.storeAvailability;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.productSku.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('ProductSku delete approval requires entityId');
    }

    await tx.productSku.update({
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

export default new ProductSkuApprovalApplyHandler();
