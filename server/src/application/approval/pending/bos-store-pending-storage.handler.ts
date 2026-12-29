
import { BosStoreStatus } from '@application/databases/prisma/sqlite-enums';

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



type BosStoreApprovalPayload = {

  storeName?: string;

  storeId?: string;

  deliveryEnabled?: string;

  kioskEnabled?: string;

  staffCount?: number;

  localVendor?: string;

  stockAlert?: string;

};

function parseBosStorePayload(data: Record<string, unknown>): BosStoreApprovalPayload {
  return {

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    storeId: (data.store_id as string | undefined) ?? (data.storeId as string | undefined),

    deliveryEnabled: (data.delivery_enabled as string | undefined) ?? (data.deliveryEnabled as string | undefined),

    kioskEnabled: (data.kiosk_enabled as string | undefined) ?? (data.kioskEnabled as string | undefined),

    staffCount: (data.staff_count as number | undefined) ?? (data.staffCount as number | undefined),

    localVendor: (data.local_vendor as string | undefined) ?? (data.localVendor as string | undefined),

    stockAlert: (data.stock_alert as string | undefined) ?? (data.stockAlert as string | undefined),

  };
}

class BosStorePendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.BOS_STORE;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseBosStorePayload(proposedData);

    if (isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.storeId) || isMissingRequiredValue(payload.deliveryEnabled) || isMissingRequiredValue(payload.kioskEnabled) || isMissingRequiredValue(payload.staffCount) || isMissingRequiredValue(payload.localVendor) || isMissingRequiredValue(payload.stockAlert)) {
      throw new ApprovalError('BosStore create payload is missing required fields');
    }

    const created = await prisma.bosStore.create({
      data: {

        storeName: payload.storeName!,

        storeId: payload.storeId!,

        deliveryEnabled: payload.deliveryEnabled!,

        kioskEnabled: payload.kioskEnabled!,

        staffCount: payload.staffCount!,

        localVendor: payload.localVendor!,

        stockAlert: payload.stockAlert!,

        status: BosStoreStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.bosStore.update({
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
    await prisma.bosStore.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.bosStore.update({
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
      await client.bosStore.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.bosStore.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.bosStore.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new BosStorePendingStorageHandler();
