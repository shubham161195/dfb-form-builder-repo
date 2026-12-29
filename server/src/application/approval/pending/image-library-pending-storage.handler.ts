
import { ImageLibraryStatus } from '@application/databases/prisma/sqlite-enums';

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

type ImageLibraryApprovalPayload = {

  image?: string;

};

function parseImageLibraryPayload(data: Record<string, unknown>): ImageLibraryApprovalPayload {
  return {

    image: (data.image as string | undefined) ?? (data.image as string | undefined),

  };
}

class ImageLibraryPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.IMAGE_LIBRARY;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseImageLibraryPayload(proposedData);

    if (!payload.image) {
      throw new ApprovalError('ImageLibrary create payload is missing required fields');
    }

    const created = await prisma.imageLibrary.create({
      data: {

        image: payload.image!,

        status: ImageLibraryStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.imageLibrary.update({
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
    await prisma.imageLibrary.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.imageLibrary.update({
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
      await client.imageLibrary.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.imageLibrary.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.imageLibrary.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new ImageLibraryPendingStorageHandler();
