
import type { CafeRecipe, Prisma } from '@prisma/client';
import type { CafeRecipeStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: CafeRecipeStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * CafeRecipe Response DTO
 */
export class CafeRecipeResponseDTO {
  id: number;

  recipe_name: string;

  recipe_id: string;

  sku_name: string;

  details: string;

  preparation_steps: string;

  ingredient_name: string;

  quantity: number;

  unit: string;

  compliance_certificate: string;

  version_no: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: CafeRecipe, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.recipe_name = record.recipeName;

    this.recipe_id = record.recipeId;

    this.sku_name = record.skuName;

    this.details = record.details;

    this.preparation_steps = record.preparationSteps;

    this.ingredient_name = record.ingredientName;

    this.quantity = record.quantity;

    this.unit = record.unit;

    this.compliance_certificate = record.complianceCertificate;

    this.version_no = record.versionNo;


    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(
    record: CafeRecipe,
    pendingApproval?: PendingApprovalRowSource | null
  ): CafeRecipeResponseDTO {
    return new CafeRecipeResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: CafeRecipe[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): CafeRecipeResponseDTO[] {
    return records.map((record) =>
      CafeRecipeResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): CafeRecipeResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      recipeName: String(proposed.recipe_name ?? proposed.recipeName ?? ''),

      recipeId: String(proposed.recipe_id ?? proposed.recipeId ?? ''),

      skuName: String(proposed.sku_name ?? proposed.skuName ?? ''),

      details: String(proposed.details ?? proposed.details ?? ''),

      preparationSteps: String(proposed.preparation_steps ?? proposed.preparationSteps ?? ''),

      ingredientName: String(proposed.ingredient_name ?? proposed.ingredientName ?? ''),

      quantity: Number(proposed.quantity ?? proposed.quantity ?? 0),

      unit: String(proposed.unit ?? proposed.unit ?? ''),

      complianceCertificate: String(proposed.compliance_certificate ?? proposed.complianceCertificate ?? ''),

      versionNo: String(proposed.version_no ?? proposed.versionNo ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as CafeRecipe;

    return CafeRecipeResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: CafeRecipe[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): CafeRecipeResponseDTO[] {
    return [
      ...CafeRecipeResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(CafeRecipeResponseDTO.fromPendingCreate),
    ];
  }
}

export class CafeRecipeSummaryDTO {
  id: number;

  recipe_name: string;

  sku_name: string;


  constructor(record: CafeRecipe) {
    this.id = record.id;

    this.recipe_name = record.recipeName;

    this.sku_name = record.skuName;

  }

  static fromModel(record: CafeRecipe): CafeRecipeSummaryDTO {
    return new CafeRecipeSummaryDTO(record);
  }

  static fromModels(records: CafeRecipe[]): CafeRecipeSummaryDTO[] {
    return records.map((record) => CafeRecipeSummaryDTO.fromModel(record));
  }
}

