
import { Prisma } from '@prisma/client';
import { CafeRecipeStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

function isMissingRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}



type CafeRecipeApprovalPayload = {

  recipeName?: string;

  recipeId?: string;

  skuName?: string;

  details?: string;

  preparationSteps?: string;

  ingredientName?: string;

  quantity?: number;

  unit?: string;

  complianceCertificate?: string;

  versionNo?: string;

  status?: string;
};

function normalizeStatus(status?: string): CafeRecipeStatus {
  return status?.toLowerCase() === 'inactive' ? CafeRecipeStatus.INACTIVE : CafeRecipeStatus.ACTIVE;
}

/**
 * Applies approved CafeRecipe mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class CafeRecipeApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.CAFE_RECIPE;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('CafeRecipe approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): CafeRecipeApprovalPayload {
    return {

      recipeName: (data.recipe_name as string | undefined) ?? (data.recipeName as string | undefined),

      recipeId: (data.recipe_id as string | undefined) ?? (data.recipeId as string | undefined),

      skuName: (data.sku_name as string | undefined) ?? (data.skuName as string | undefined),

      details: data.details as string | undefined,

      preparationSteps: (data.preparation_steps as string | undefined) ?? (data.preparationSteps as string | undefined),

      ingredientName: (data.ingredient_name as string | undefined) ?? (data.ingredientName as string | undefined),

      quantity: data.quantity as number | undefined,

      unit: data.unit as string | undefined,

      complianceCertificate: (data.compliance_certificate as string | undefined) ?? (data.complianceCertificate as string | undefined),

      versionNo: (data.version_no as string | undefined) ?? (data.versionNo as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.recipeName) || isMissingRequiredValue(payload.recipeId) || isMissingRequiredValue(payload.skuName) || isMissingRequiredValue(payload.details) || isMissingRequiredValue(payload.preparationSteps) || isMissingRequiredValue(payload.ingredientName) || isMissingRequiredValue(payload.quantity) || isMissingRequiredValue(payload.unit) || isMissingRequiredValue(payload.complianceCertificate) || isMissingRequiredValue(payload.versionNo)) {
      throw new ApprovalError('CafeRecipe create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.cafeRecipe.update({
        where: { id: ctx.entityId },
        data: {


          recipeName: payload.recipeName!,



          recipeId: payload.recipeId!,



          skuName: payload.skuName!,



          details: payload.details!,



          preparationSteps: payload.preparationSteps!,



          ingredientName: payload.ingredientName!,



          quantity: payload.quantity!,



          unit: payload.unit!,



          complianceCertificate: payload.complianceCertificate!,



          versionNo: payload.versionNo!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.cafeRecipe.create({
      data: {


        recipeName: payload.recipeName!,



        recipeId: payload.recipeId!,



        skuName: payload.skuName!,



        details: payload.details!,



        preparationSteps: payload.preparationSteps!,



        ingredientName: payload.ingredientName!,



        quantity: payload.quantity!,



        unit: payload.unit!,



        complianceCertificate: payload.complianceCertificate!,



        versionNo: payload.versionNo!,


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
      throw new ApprovalError('CafeRecipe update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.CafeRecipeUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.recipeName !== undefined) {

      updateData.recipeName = payload.recipeName;

    }

    if (payload.recipeId !== undefined) {

      updateData.recipeId = payload.recipeId;

    }

    if (payload.skuName !== undefined) {

      updateData.skuName = payload.skuName;

    }

    if (payload.details !== undefined) {

      updateData.details = payload.details;

    }

    if (payload.preparationSteps !== undefined) {

      updateData.preparationSteps = payload.preparationSteps;

    }

    if (payload.ingredientName !== undefined) {

      updateData.ingredientName = payload.ingredientName;

    }

    if (payload.quantity !== undefined) {

      updateData.quantity = payload.quantity;

    }

    if (payload.unit !== undefined) {

      updateData.unit = payload.unit;

    }

    if (payload.complianceCertificate !== undefined) {

      updateData.complianceCertificate = payload.complianceCertificate;

    }

    if (payload.versionNo !== undefined) {

      updateData.versionNo = payload.versionNo;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.cafeRecipe.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('CafeRecipe delete approval requires entityId');
    }

    await tx.cafeRecipe.update({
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

export default new CafeRecipeApprovalApplyHandler();
