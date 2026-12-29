
import { MaterialStatus } from '@application/databases/prisma/sqlite-enums';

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

type MaterialApprovalPayload = {

  name?: string;

  imageId?: number | null;

};

function parseMaterialPayload(data: Record<string, unknown>): MaterialApprovalPayload {
  return {

    name: (data.name as string | undefined) ?? (data.name as string | undefined),

    imageId:
      (data.image_id as number | null | undefined) ??
      (data.imageId as number | null | undefined),

  };
}

class MaterialPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.MATERIAL;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseMaterialPayload(proposedData);

    if (!payload.name) {
      throw new ApprovalError('Material create payload is missing required fields');
    }

    const created = await prisma.material.create({
      data: {

        name: payload.name!,

        imageId: payload.imageId ?? null,

        status: MaterialStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.material.update({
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
    await prisma.material.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.material.update({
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
      await client.material.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.material.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.material.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new MaterialPendingStorageHandler();
