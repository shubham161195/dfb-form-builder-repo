import { Prisma } from '@prisma/client';
import { SkuStatus } from '@application/databases/prisma/sqlite-enums';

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

type SkuApprovalPayload = {

  name?: string;

  defaultRecipeId?: number | null;

  description?: string | null;

  imageId1?: number | null;

  imageId2?: number | null;

  imageId3?: number | null;

  skuType?: string | Prisma.JsonValue | null;

};

function parseSkuPayload(data: Record<string, unknown>): SkuApprovalPayload {
  return {

    name: data.name as string | undefined,

    defaultRecipeId:
      (data.default_recipe_id as number | null | undefined) ??
      (data.defaultRecipeId as number | null | undefined),

    description: (data.description as string | null | undefined) ?? undefined,

    imageId1:
      (data.image_id1 as number | null | undefined) ??
      (data.imageId1 as number | null | undefined),

    imageId2:
      (data.image_id2 as number | null | undefined) ??
      (data.imageId2 as number | null | undefined),

    imageId3:
      (data.image_id3 as number | null | undefined) ??
      (data.imageId3 as number | null | undefined),

    skuType:
      (data.sku_type as string | Prisma.JsonValue | null | undefined) ??
      (data.skuType as string | Prisma.JsonValue | null | undefined),

  };
}

class SkuPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.SKU;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseSkuPayload(proposedData);

    if (!payload.name) {
      throw new ApprovalError('Sku create payload is missing required fields');
    }

    const created = await prisma.skuMaster.create({
      data: {

        name: payload.name!,

        defaultRecipeId: payload.defaultRecipeId ?? null,

        description: payload.description ?? null,

        imageId1: payload.imageId1 ?? null,

        imageId2: payload.imageId2 ?? null,

        imageId3: payload.imageId3 ?? null,

        skuType: (payload.skuType ?? null) as Prisma.InputJsonValue,

        status: SkuStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.skuMaster.update({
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
    await prisma.skuMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.skuMaster.update({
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
      await client.skuMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.skuMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.skuMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new SkuPendingStorageHandler();
