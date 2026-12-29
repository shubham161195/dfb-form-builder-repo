
import type { PricePlan, Prisma } from '@prisma/client';
import type { PricePlanStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: PricePlanStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * PricePlan Response DTO
 */
export class PricePlanResponseDTO {
  id: number;

  sku_name: string;

  cluster_name: string;

  base_price: number;

  channel: string;

  region: string;

  store_name: string;

  promo_price: number;

  start_date: string;

  end_date: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: PricePlan, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.sku_name = record.skuName;

    this.cluster_name = record.clusterName;

    this.base_price = record.basePrice;

    this.channel = record.channel;

    this.region = record.region;

    this.store_name = record.storeName;

    this.promo_price = record.promoPrice;

    this.start_date = record.startDate;

    this.end_date = record.endDate;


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
    record: PricePlan,
    pendingApproval?: PendingApprovalRowSource | null
  ): PricePlanResponseDTO {
    return new PricePlanResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: PricePlan[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): PricePlanResponseDTO[] {
    return records.map((record) =>
      PricePlanResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): PricePlanResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      skuName: String(proposed.sku_name ?? proposed.skuName ?? ''),

      clusterName: String(proposed.cluster_name ?? proposed.clusterName ?? ''),

      basePrice: Number(proposed.base_price ?? proposed.basePrice ?? 0),

      channel: String(proposed.channel ?? proposed.channel ?? ''),

      region: String(proposed.region ?? proposed.region ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      promoPrice: Number(proposed.promo_price ?? proposed.promoPrice ?? 0),

      startDate: String(proposed.start_date ?? proposed.startDate ?? ''),

      endDate: String(proposed.end_date ?? proposed.endDate ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as PricePlan;

    return PricePlanResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: PricePlan[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): PricePlanResponseDTO[] {
    return [
      ...PricePlanResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(PricePlanResponseDTO.fromPendingCreate),
    ];
  }
}

export class PricePlanSummaryDTO {
  id: number;

  sku_name: string;

  cluster_name: string;


  constructor(record: PricePlan) {
    this.id = record.id;

    this.sku_name = record.skuName;

    this.cluster_name = record.clusterName;

  }

  static fromModel(record: PricePlan): PricePlanSummaryDTO {
    return new PricePlanSummaryDTO(record);
  }

  static fromModels(records: PricePlan[]): PricePlanSummaryDTO[] {
    return records.map((record) => PricePlanSummaryDTO.fromModel(record));
  }
}

