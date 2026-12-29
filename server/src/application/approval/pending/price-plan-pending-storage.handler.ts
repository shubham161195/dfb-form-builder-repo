
import { PricePlanStatus } from '@application/databases/prisma/sqlite-enums';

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

};

function parsePricePlanPayload(data: Record<string, unknown>): PricePlanApprovalPayload {
  return {

    skuName: (data.sku_name as string | undefined) ?? (data.skuName as string | undefined),

    clusterName: (data.cluster_name as string | undefined) ?? (data.clusterName as string | undefined),

    basePrice: (data.base_price as number | undefined) ?? (data.basePrice as number | undefined),

    channel: (data.channel as string | undefined) ?? (data.channel as string | undefined),

    region: (data.region as string | undefined) ?? (data.region as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    promoPrice: (data.promo_price as number | undefined) ?? (data.promoPrice as number | undefined),

    startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

    endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

  };
}

class PricePlanPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.PRICE_PLAN;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parsePricePlanPayload(proposedData);

    if (isMissingRequiredValue(payload.skuName) || isMissingRequiredValue(payload.clusterName) || isMissingRequiredValue(payload.basePrice) || isMissingRequiredValue(payload.channel) || isMissingRequiredValue(payload.region) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.promoPrice) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate)) {
      throw new ApprovalError('PricePlan create payload is missing required fields');
    }

    const created = await prisma.pricePlan.create({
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

        status: PricePlanStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.pricePlan.update({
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
    await prisma.pricePlan.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.pricePlan.update({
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
      await client.pricePlan.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.pricePlan.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.pricePlan.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new PricePlanPendingStorageHandler();
