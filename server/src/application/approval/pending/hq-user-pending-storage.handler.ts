
import { HqUserStatus } from '@application/databases/prisma/sqlite-enums';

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



type HqUserApprovalPayload = {

  fullName?: string;

  email?: string;

  phone?: string;

  roleName?: string;

  region?: string;

  storeName?: string;

  auditNotes?: string;

};

function parseHqUserPayload(data: Record<string, unknown>): HqUserApprovalPayload {
  return {

    fullName: (data.full_name as string | undefined) ?? (data.fullName as string | undefined),

    email: (data.email as string | undefined) ?? (data.email as string | undefined),

    phone: (data.phone as string | undefined) ?? (data.phone as string | undefined),

    roleName: (data.role_name as string | undefined) ?? (data.roleName as string | undefined),

    region: (data.region as string | undefined) ?? (data.region as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    auditNotes: (data.audit_notes as string | undefined) ?? (data.auditNotes as string | undefined),

  };
}

class HqUserPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.HQ_USER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseHqUserPayload(proposedData);

    if (isMissingRequiredValue(payload.fullName) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.roleName) || isMissingRequiredValue(payload.region) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.auditNotes)) {
      throw new ApprovalError('HqUser create payload is missing required fields');
    }

    const created = await prisma.hqUser.create({
      data: {

        fullName: payload.fullName!,

        email: payload.email!,

        phone: payload.phone!,

        roleName: payload.roleName!,

        region: payload.region!,

        storeName: payload.storeName!,

        auditNotes: payload.auditNotes!,

        status: HqUserStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.hqUser.update({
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
    await prisma.hqUser.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.hqUser.update({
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
      await client.hqUser.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.hqUser.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.hqUser.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new HqUserPendingStorageHandler();
