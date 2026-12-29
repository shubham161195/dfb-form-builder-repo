import type { SkuMaster, Prisma } from '@prisma/client';
import type { SkuStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: SkuStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

type ImageLibrarySummary = {
  id: number;
  image: string | null;
} | null;

function mapImageRelation(row: { id: number; image?: string | null } | null | undefined): ImageLibrarySummary {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    image: row.image ?? null,
  };
}

/**
 * Sku Response DTO
 */
export class SkuResponseDTO {
  id: number;

  name: string;

  default_recipe_id: number | null;

  description: string | null;

  image_id1: number | null;

  image_id2: number | null;

  image_id3: number | null;

  sku_type: Prisma.JsonValue | null;

  image1: ImageLibrarySummary;

  image2: ImageLibrarySummary;

  image3: ImageLibrarySummary;

  defaultRecipe: {
    id: number;
    default_recipe_name?: string;
    default_recipe_code?: string;
  } | null;

  recipes: Array<{
    id: number;
    version: string;
    recipe_name: string;
    recipe_preparation: string | null;
    status: 'active' | 'inactive';
  }>;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: SkuMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;

    this.default_recipe_id = record.defaultRecipeId;

    this.description = record.description;

    this.image_id1 = record.imageId1;

    this.image_id2 = record.imageId2;

    this.image_id3 = record.imageId3;

    this.sku_type = record.skuType;

    this.image1 = mapImageRelation((record as any).image1);
    this.image2 = mapImageRelation((record as any).image2);
    this.image3 = mapImageRelation((record as any).image3);

    const _defaultRecipe = (record as any).defaultRecipe;
    this.defaultRecipe = _defaultRecipe
      ? {
          id: _defaultRecipe.id,
          default_recipe_name: _defaultRecipe.defaultRecipeName,
          default_recipe_code: _defaultRecipe.defaultRecipeCode,
        }
      : null;

    const _recipes = (record as any).recipes as
      | Array<{
          id: number;
          version: string;
          recipeName: string;
          recipePreparation?: string | null;
          status: SkuStatus | string;
        }>
      | undefined;
    this.recipes = (_recipes ?? []).map((r) => ({
      id: r.id,
      version: r.version,
      recipe_name: r.recipeName,
      recipe_preparation: r.recipePreparation ?? null,
      status: String(r.status).toLowerCase() === 'inactive' ? 'inactive' : 'active',
    }));

    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  static fromModel(
    record: SkuMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): SkuResponseDTO {
    return new SkuResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: SkuMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): SkuResponseDTO[] {
    return records.map((record) =>
      SkuResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): SkuResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const optionalId = (value: unknown): number | null => {
      if (value === undefined || value === null || value === '') {
        return null;
      }
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    };
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? ''),

      defaultRecipeId: optionalId(proposed.default_recipe_id ?? proposed.defaultRecipeId),

      description: (proposed.description as string | null) ?? null,

      imageId1: optionalId(proposed.image_id1 ?? proposed.imageId1),

      imageId2: optionalId(proposed.image_id2 ?? proposed.imageId2),

      imageId3: optionalId(proposed.image_id3 ?? proposed.imageId3),

      skuType: (proposed.sku_type as Prisma.JsonValue | null) ?? (proposed.skuType as Prisma.JsonValue | null) ?? null,

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
      recipes: [
        {
          id: 0,
          version: String(proposed.version ?? ''),
          recipeName: String(proposed.recipe_name ?? proposed.recipeName ?? ''),
          recipePreparation:
            (proposed.recipe_preparation as string | null) ??
            (proposed.recipePreparation as string | null) ??
            null,
          status: 'ACTIVE',
        },
      ],
    } as unknown as SkuMaster;

    return SkuResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: SkuMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): SkuResponseDTO[] {
    return [
      ...SkuResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(SkuResponseDTO.fromPendingCreate),
    ];
  }
}

export class SkuSummaryDTO {
  id: number;

  name: string;


  constructor(record: SkuMaster) {
    this.id = record.id;

    this.name = record.name;

  }

  static fromModel(record: SkuMaster): SkuSummaryDTO {
    return new SkuSummaryDTO(record);
  }

  static fromModels(records: SkuMaster[]): SkuSummaryDTO[] {
    return records.map((record) => SkuSummaryDTO.fromModel(record));
  }
}