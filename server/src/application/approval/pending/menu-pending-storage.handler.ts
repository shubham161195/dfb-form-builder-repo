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

export type { EntityPendingStorageHandler };

type MenuApprovalPayload = {
  name?: string;
  route?: string;
  parentId?: number | null;
  icon?: string | null;
  sortOrder?: number;
  isActive?: boolean;
};

function parseMenuPayload(data: Record<string, unknown>): MenuApprovalPayload {
  return {
    name: data.name as string | undefined,
    route: data.route as string | undefined,
    parentId:
      (data.parent_id as number | null | undefined) ??
      (data.parentId as number | null | undefined),
    icon: (data.icon as string | null | undefined) ?? undefined,
    sortOrder:
      (data.sort_order as number | undefined) ?? (data.sortOrder as number | undefined),
    isActive:
      (data.is_active as boolean | undefined) ?? (data.isActive as boolean | undefined),
  };
}

class MenuPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.MENU;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseMenuPayload(proposedData);
    if (!payload.name || !payload.route) {
      throw new ApprovalError('Menu create payload requires name and route');
    }

    const created = await prisma.menu.create({
      data: {
        name: payload.name,
        route: payload.route,
        parentId: payload.parentId ?? null,
        icon: payload.icon ?? null,
        sortOrder: payload.sortOrder ?? 0,
        isActive: false,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.menu.update({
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
    await prisma.menu.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.menu.update({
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
      await client.menu.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.menu.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.menu.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new MenuPendingStorageHandler();
