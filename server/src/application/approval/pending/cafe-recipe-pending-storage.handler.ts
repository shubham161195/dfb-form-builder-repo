
import { CafeRecipeStatus } from '@application/databases/prisma/sqlite-enums';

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

};

function parseCafeRecipePayload(data: Record<string, unknown>): CafeRecipeApprovalPayload {
  return {

    recipeName: (data.recipe_name as string | undefined) ?? (data.recipeName as string | undefined),

    recipeId: (data.recipe_id as string | undefined) ?? (data.recipeId as string | undefined),

    skuName: (data.sku_name as string | undefined) ?? (data.skuName as string | undefined),

    details: (data.details as string | undefined) ?? (data.details as string | undefined),

    preparationSteps: (data.preparation_steps as string | undefined) ?? (data.preparationSteps as string | undefined),

    ingredientName: (data.ingredient_name as string | undefined) ?? (data.ingredientName as string | undefined),

    quantity: (data.quantity as number | undefined) ?? (data.quantity as number | undefined),

    unit: (data.unit as string | undefined) ?? (data.unit as string | undefined),

    complianceCertificate: (data.compliance_certificate as string | undefined) ?? (data.complianceCertificate as string | undefined),

    versionNo: (data.version_no as string | undefined) ?? (data.versionNo as string | undefined),

  };
}

class CafeRecipePendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.CAFE_RECIPE;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseCafeRecipePayload(proposedData);

    if (isMissingRequiredValue(payload.recipeName) || isMissingRequiredValue(payload.recipeId) || isMissingRequiredValue(payload.skuName) || isMissingRequiredValue(payload.details) || isMissingRequiredValue(payload.preparationSteps) || isMissingRequiredValue(payload.ingredientName) || isMissingRequiredValue(payload.quantity) || isMissingRequiredValue(payload.unit) || isMissingRequiredValue(payload.complianceCertificate) || isMissingRequiredValue(payload.versionNo)) {
      throw new ApprovalError('CafeRecipe create payload is missing required fields');
    }

    const created = await prisma.cafeRecipe.create({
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

        status: CafeRecipeStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.cafeRecipe.update({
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
    await prisma.cafeRecipe.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.cafeRecipe.update({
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
      await client.cafeRecipe.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.cafeRecipe.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.cafeRecipe.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new CafeRecipePendingStorageHandler();
