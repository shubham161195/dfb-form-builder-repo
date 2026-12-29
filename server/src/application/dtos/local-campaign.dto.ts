
import type { LocalCampaign, Prisma } from '@prisma/client';
import type { LocalCampaignStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: LocalCampaignStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * LocalCampaign Response DTO
 */
export class LocalCampaignResponseDTO {
  id: number;

  offer_name: string;

  offer_type: string;

  store_name: string;

  start_date: string;

  end_date: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: LocalCampaign, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.offer_name = record.offerName;

    this.offer_type = record.offerType;

    this.store_name = record.storeName;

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
    record: LocalCampaign,
    pendingApproval?: PendingApprovalRowSource | null
  ): LocalCampaignResponseDTO {
    return new LocalCampaignResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: LocalCampaign[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): LocalCampaignResponseDTO[] {
    return records.map((record) =>
      LocalCampaignResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): LocalCampaignResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      offerName: String(proposed.offer_name ?? proposed.offerName ?? ''),

      offerType: String(proposed.offer_type ?? proposed.offerType ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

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
    } as LocalCampaign;

    return LocalCampaignResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: LocalCampaign[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): LocalCampaignResponseDTO[] {
    return [
      ...LocalCampaignResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(LocalCampaignResponseDTO.fromPendingCreate),
    ];
  }
}

export class LocalCampaignSummaryDTO {
  id: number;

  offer_name: string;

  store_name: string;


  constructor(record: LocalCampaign) {
    this.id = record.id;

    this.offer_name = record.offerName;

    this.store_name = record.storeName;

  }

  static fromModel(record: LocalCampaign): LocalCampaignSummaryDTO {
    return new LocalCampaignSummaryDTO(record);
  }

  static fromModels(records: LocalCampaign[]): LocalCampaignSummaryDTO[] {
    return records.map((record) => LocalCampaignSummaryDTO.fromModel(record));
  }
}

