
import { MenuCardStatus } from '@application/databases/prisma/sqlite-enums';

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

type MenuCardApprovalPayload = {

  name?: string;

  menuCard?: string;

};

function parseMenuCardPayload(data: Record<string, unknown>): MenuCardApprovalPayload {
  return {

    name: (data.name as string | undefined) ?? (data.name as string | undefined),

    menuCard: (data.menu_card as string | undefined) ?? (data.menuCard as string | undefined),

  };
}

class MenuCardPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.MENU_CARD;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseMenuCardPayload(proposedData);

    if (!payload.name || !payload.menuCard) {
      throw new ApprovalError('MenuCard create payload is missing required fields');
    }

    const created = await prisma.menuCardMaster.create({
      data: {

        name: payload.name!,

        menuCard: payload.menuCard!,

        status: MenuCardStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.menuCardMaster.update({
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
    await prisma.menuCardMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.menuCardMaster.update({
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
      await client.menuCardMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.menuCardMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.menuCardMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new MenuCardPendingStorageHandler();
