
import { ProductSkuStatus } from '@application/databases/prisma/sqlite-enums';

import {
  ApprovalAction,
  ApprovalEntityType,
  RecordApprovalStatus,
} from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import prisma from '../../databases/prisma/prisma.client';
import type { EntityPendingStorageHandler } from './entity-pending-storage.types';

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

};

function parseProductSkuPayload(data: Record<string, unknown>): ProductSkuApprovalPayload {
  return {

    skuName: (data.sku_name as string | undefined) ?? (data.skuName as string | undefined),

    skuId: (data.sku_id as string | undefined) ?? (data.skuId as string | undefined),

    category: (data.category as string | undefined) ?? (data.category as string | undefined),

    details: (data.details as string | undefined) ?? (data.details as string | undefined),

    startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

    endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

    sizeVariant: (data.size_variant as string | undefined) ?? (data.sizeVariant as string | undefined),

    recipeName: (data.recipe_name as string | undefined) ?? (data.recipeName as string | undefined),

    basePrice: (data.base_price as number | undefined) ?? (data.basePrice as number | undefined),

    storeAvailability: (data.store_availability as string | undefined) ?? (data.storeAvailability as string | undefined),

  };
}

class ProductSkuPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.PRODUCT_SKU;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseProductSkuPayload(proposedData);

    if (isMissingRequiredValue(payload.skuName) || isMissingRequiredValue(payload.skuId) || isMissingRequiredValue(payload.category) || isMissingRequiredValue(payload.details) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate) || isMissingRequiredValue(payload.sizeVariant) || isMissingRequiredValue(payload.recipeName) || isMissingRequiredValue(payload.basePrice) || isMissingRequiredValue(payload.storeAvailability)) {
      throw new ApprovalError('ProductSku create payload is missing required fields');
    }

    const created = await prisma.productSku.create({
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

        status: ProductSkuStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.productSku.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageUpdate(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    _proposedData: Record<string, unknown>,
    requestId: number
  ): Promise<void> {
    await prisma.productSku.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.productSku.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async rollbackPending(
    entityId: number,
    action: ApprovalAction,
    tx?: ApprovalTransactionClient
  ): Promise<void> {
    const client = tx ?? prisma;

    if (action === ApprovalAction.CREATE) {
      await client.productSku.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.productSku.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.productSku.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new ProductSkuPendingStorageHandler();
