
import { RoOwnershipTypeStatus } from '@application/databases/prisma/sqlite-enums';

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

type RoOwnershipTypeApprovalPayload = {

  name?: string;

};

function parseRoOwnershipTypePayload(data: Record<string, unknown>): RoOwnershipTypeApprovalPayload {
  return {

    name: (data.name as string | undefined) ?? (data.name as string | undefined),

  };
}

class RoOwnershipTypePendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.RO_OWNERSHIP_TYPE;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseRoOwnershipTypePayload(proposedData);

    if (!payload.name) {
      throw new ApprovalError('RoOwnershipType create payload is missing required fields');
    }

    const created = await prisma.roOwnershipType.create({
      data: {

        name: payload.name!,

        status: RoOwnershipTypeStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.roOwnershipType.update({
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
    await prisma.roOwnershipType.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.roOwnershipType.update({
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
      await client.roOwnershipType.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.roOwnershipType.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.roOwnershipType.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new RoOwnershipTypePendingStorageHandler();
