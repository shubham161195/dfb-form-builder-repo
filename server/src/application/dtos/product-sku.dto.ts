
import type { ProductSku, Prisma } from '@prisma/client';
import type { ProductSkuStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: ProductSkuStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * ProductSku Response DTO
 */
export class ProductSkuResponseDTO {
  id: number;

  sku_name: string;

  sku_id: string;

  category: string;

  details: string;

  start_date: string;

  end_date: string;

  size_variant: string;

  recipe_name: string;

  base_price: number;

  store_availability: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: ProductSku, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.sku_name = record.skuName;

    this.sku_id = record.skuId;

    this.category = record.category;

    this.details = record.details;

    this.start_date = record.startDate;

    this.end_date = record.endDate;

    this.size_variant = record.sizeVariant;

    this.recipe_name = record.recipeName;

    this.base_price = record.basePrice;

    this.store_availability = record.storeAvailability;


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
    record: ProductSku,
    pendingApproval?: PendingApprovalRowSource | null
  ): ProductSkuResponseDTO {
    return new ProductSkuResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: ProductSku[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): ProductSkuResponseDTO[] {
    return records.map((record) =>
      ProductSkuResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): ProductSkuResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      skuName: String(proposed.sku_name ?? proposed.skuName ?? ''),

      skuId: String(proposed.sku_id ?? proposed.skuId ?? ''),

      category: String(proposed.category ?? proposed.category ?? ''),

      details: String(proposed.details ?? proposed.details ?? ''),

      startDate: String(proposed.start_date ?? proposed.startDate ?? ''),

      endDate: String(proposed.end_date ?? proposed.endDate ?? ''),

      sizeVariant: String(proposed.size_variant ?? proposed.sizeVariant ?? ''),

      recipeName: String(proposed.recipe_name ?? proposed.recipeName ?? ''),

      basePrice: Number(proposed.base_price ?? proposed.basePrice ?? 0),

      storeAvailability: String(proposed.store_availability ?? proposed.storeAvailability ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as ProductSku;

    return ProductSkuResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: ProductSku[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): ProductSkuResponseDTO[] {
    return [
      ...ProductSkuResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(ProductSkuResponseDTO.fromPendingCreate),
    ];
  }
}

export class ProductSkuSummaryDTO {
  id: number;

  sku_name: string;

  recipe_name: string;


  constructor(record: ProductSku) {
    this.id = record.id;

    this.sku_name = record.skuName;

    this.recipe_name = record.recipeName;

  }

  static fromModel(record: ProductSku): ProductSkuSummaryDTO {
    return new ProductSkuSummaryDTO(record);
  }

  static fromModels(records: ProductSku[]): ProductSkuSummaryDTO[] {
    return records.map((record) => ProductSkuSummaryDTO.fromModel(record));
  }
}

