
import { StoreStaffAccountStatus } from '@application/databases/prisma/sqlite-enums';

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



type StoreStaffAccountApprovalPayload = {

  staffName?: string;

  userId?: string;

  roleName?: string;

  storeName?: string;

  phone?: string;

};

function parseStoreStaffAccountPayload(data: Record<string, unknown>): StoreStaffAccountApprovalPayload {
  return {

    staffName: (data.staff_name as string | undefined) ?? (data.staffName as string | undefined),

    userId: (data.user_id as string | undefined) ?? (data.userId as string | undefined),

    roleName: (data.role_name as string | undefined) ?? (data.roleName as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    phone: (data.phone as string | undefined) ?? (data.phone as string | undefined),

  };
}

class StoreStaffAccountPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.STORE_STAFF_ACCOUNT;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseStoreStaffAccountPayload(proposedData);

    if (isMissingRequiredValue(payload.staffName) || isMissingRequiredValue(payload.userId) || isMissingRequiredValue(payload.roleName) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.phone)) {
      throw new ApprovalError('StoreStaffAccount create payload is missing required fields');
    }

    const created = await prisma.storeStaffAccount.create({
      data: {

        staffName: payload.staffName!,

        userId: payload.userId!,

        roleName: payload.roleName!,

        storeName: payload.storeName!,

        phone: payload.phone!,

        status: StoreStaffAccountStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.storeStaffAccount.update({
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
    await prisma.storeStaffAccount.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.storeStaffAccount.update({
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
      await client.storeStaffAccount.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.storeStaffAccount.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.storeStaffAccount.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new StoreStaffAccountPendingStorageHandler();
