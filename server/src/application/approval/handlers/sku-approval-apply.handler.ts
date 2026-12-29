import { Prisma } from '@prisma/client';
import { RecipeStatus, SkuStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

type SkuApprovalPayload = {
  name?: string;
  defaultRecipeId?: number | null;
  description?: string | null;
  imageId1?: number | null;
  imageId2?: number | null;
  imageId3?: number | null;
  skuType?: string | Prisma.JsonValue | null;
  status?: string;
  version?: string;
  recipeName?: string;
  recipePreparation?: string | null;
  recipeId?: number;
  recipeStatus?: string;
};

function normalizeSkuStatus(status?: string): SkuStatus {
  return status?.toLowerCase() === 'inactive' ? SkuStatus.INACTIVE : SkuStatus.ACTIVE;
}

function normalizeRecipeStatus(status?: string): RecipeStatus {
  return status?.toLowerCase() === 'inactive' ? RecipeStatus.INACTIVE : RecipeStatus.ACTIVE;
}

/**
 * Applies approved Sku mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class SkuApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.SKU;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('Sku approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): SkuApprovalPayload {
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
      status: data.status as string | undefined,
      version: data.version as string | undefined,
      recipeName: (data.recipe_name as string | undefined) ?? (data.recipeName as string | undefined),
      recipePreparation:
        (data.recipe_preparation as string | null | undefined) ??
        (data.recipePreparation as string | null | undefined),
      recipeId:
        (data.recipe_id as number | undefined) ?? (data.recipeId as number | undefined),
      recipeStatus:
        (data.recipe_status as string | undefined) ?? (data.recipeStatus as string | undefined),
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (!payload.name) {
      throw new ApprovalError('Sku create payload is missing required fields');
    }

    if (!payload.version || !payload.recipeName || !payload.recipePreparation) {
      throw new ApprovalError('Sku create payload is missing required recipe fields');
    }

    let skuId: number;

    if (ctx.entityId) {
      await tx.skuMaster.update({
        where: { id: ctx.entityId },
        data: {
          name: payload.name!,
          defaultRecipeId: payload.defaultRecipeId ?? null,
          description: payload.description ?? null,
          imageId1: payload.imageId1 ?? null,
          imageId2: payload.imageId2 ?? null,
          imageId3: payload.imageId3 ?? null,
          skuType: (payload.skuType ?? null) as Prisma.InputJsonValue,
          status: normalizeSkuStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      skuId = ctx.entityId;
    } else {
      const record = await tx.skuMaster.create({
        data: {
          name: payload.name!,
          defaultRecipeId: payload.defaultRecipeId ?? null,
          description: payload.description ?? null,
          imageId1: payload.imageId1 ?? null,
          imageId2: payload.imageId2 ?? null,
          imageId3: payload.imageId3 ?? null,
          skuType: (payload.skuType ?? null) as Prisma.InputJsonValue,
          status: normalizeSkuStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          createdBy: ctx.actorId,
          updatedBy: ctx.actorId,
        },
      });
      skuId = record.id;
    }

    await tx.recipeMaster.create({
      data: {
        version: payload.version!,
        recipeName: payload.recipeName!,
        recipePreparation: payload.recipePreparation!,
        skuId,
        status:
          payload.recipeStatus?.toLowerCase() === 'inactive'
            ? RecipeStatus.INACTIVE
            : RecipeStatus.ACTIVE,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return skuId;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Sku update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.SkuMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.name !== undefined) {
      updateData.name = payload.name;
    }

    if (payload.defaultRecipeId !== undefined) {
      updateData.defaultRecipeId = payload.defaultRecipeId;
    }

    if (payload.description !== undefined) {
      updateData.description = payload.description;
    }

    if (payload.imageId1 !== undefined) {
      updateData.imageId1 = payload.imageId1;
    }

    if (payload.imageId2 !== undefined) {
      updateData.imageId2 = payload.imageId2;
    }

    if (payload.imageId3 !== undefined) {
      updateData.imageId3 = payload.imageId3;
    }

    if (payload.skuType !== undefined) {
      updateData.skuType = payload.skuType as Prisma.InputJsonValue;
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeSkuStatus(payload.status);
    }

    await tx.skuMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    if (payload.recipeId !== undefined) {
      const owned = await tx.recipeMaster.findFirst({
        where: {
          id: payload.recipeId,
          skuId: entityId,
          deletedAt: null,
        },
      });
      if (!owned) {
        throw new ApprovalError('Recipe not found for this SKU');
      }

      const recipeUpdate: Prisma.RecipeMasterUncheckedUpdateInput = {
        ...clearPendingApprovalData(),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        updatedBy: ctx.actorId,
      };
      if (payload.version !== undefined) recipeUpdate.version = payload.version;
      if (payload.recipeName !== undefined) recipeUpdate.recipeName = payload.recipeName;
      if (payload.recipePreparation !== undefined) {
        recipeUpdate.recipePreparation = payload.recipePreparation;
      }
      if (payload.recipeStatus !== undefined) {
        recipeUpdate.status = normalizeRecipeStatus(payload.recipeStatus);
      }

      await tx.recipeMaster.update({ where: { id: payload.recipeId }, data: recipeUpdate });
    }

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Sku delete approval requires entityId');
    }

    await tx.skuMaster.update({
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

export default new SkuApprovalApplyHandler();
