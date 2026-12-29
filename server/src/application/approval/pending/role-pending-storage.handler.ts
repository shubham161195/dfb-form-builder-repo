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

type RoleApprovalPayload = {
  name?: string;
  description?: string | null;
};

function parseRolePayload(data: Record<string, unknown>): RoleApprovalPayload {
  return {
    name: data.name as string | undefined,
    description: (data.description as string | null | undefined) ?? undefined,
  };
}

class RolePendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.ROLE;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseRolePayload(proposedData);
    if (!payload.name) {
      throw new ApprovalError('Role create payload requires name');
    }

    const created = await prisma.role.create({
      data: {
        name: payload.name,
        description: payload.description ?? null,
        status: false,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.role.update({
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
    await prisma.role.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.role.update({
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
      await client.role.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.role.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.role.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new RolePendingStorageHandler();
