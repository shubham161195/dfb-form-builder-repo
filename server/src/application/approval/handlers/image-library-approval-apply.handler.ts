
import { Prisma } from '@prisma/client';
import { ImageLibraryStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

type ImageLibraryApprovalPayload = {

  image?: string;

  status?: string;
};

function normalizeStatus(status?: string): ImageLibraryStatus {
  return status?.toLowerCase() === 'inactive' ? ImageLibraryStatus.INACTIVE : ImageLibraryStatus.ACTIVE;
}

/**
 * Applies approved ImageLibrary mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class ImageLibraryApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.IMAGE_LIBRARY;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('ImageLibrary approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): ImageLibraryApprovalPayload {
    return {

      image: data.image as string | undefined,

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (!payload.image) {
      throw new ApprovalError('ImageLibrary create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.imageLibrary.update({
        where: { id: ctx.entityId },
        data: {

          image: payload.image!,

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.imageLibrary.create({
      data: {

        image: payload.image!,

        status: normalizeStatus(payload.status),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return record.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('ImageLibrary update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.ImageLibraryUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.image !== undefined) {
      updateData.image = payload.image;
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.imageLibrary.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('ImageLibrary delete approval requires entityId');
    }

    await tx.imageLibrary.update({
      where: { id: entityId },
      data: {
        ...softDeleteData(),
        ...clearPendingApprovalData(),
        updatedBy: ctx.actorId,
      },
    });

    return entityId;
  }
}

export default new ImageLibraryApprovalApplyHandler();
