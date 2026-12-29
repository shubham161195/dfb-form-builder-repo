
import type { LoyaltyScheme, Prisma } from '@prisma/client';
import type { LoyaltySchemeStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: LoyaltySchemeStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * LoyaltyScheme Response DTO
 */
export class LoyaltySchemeResponseDTO {
  id: number;

  customer_name: string;

  tier_name: string;

  email: string;

  phone: string;

  loyalty_number: string;

  points_per_hundred: number;

  spend_threshold: number;

  offer_name: string;

  city: string;

  start_date: string;

  end_date: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: LoyaltyScheme, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.customer_name = record.customerName;

    this.tier_name = record.tierName;

    this.email = record.email;

    this.phone = record.phone;

    this.loyalty_number = record.loyaltyNumber;

    this.points_per_hundred = record.pointsPerHundred;

    this.spend_threshold = record.spendThreshold;

    this.offer_name = record.offerName;

    this.city = record.city;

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
    record: LoyaltyScheme,
    pendingApproval?: PendingApprovalRowSource | null
  ): LoyaltySchemeResponseDTO {
    return new LoyaltySchemeResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: LoyaltyScheme[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): LoyaltySchemeResponseDTO[] {
    return records.map((record) =>
      LoyaltySchemeResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): LoyaltySchemeResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      customerName: String(proposed.customer_name ?? proposed.customerName ?? ''),

      tierName: String(proposed.tier_name ?? proposed.tierName ?? ''),

      email: String(proposed.email ?? proposed.email ?? ''),

      phone: String(proposed.phone ?? proposed.phone ?? ''),

      loyaltyNumber: String(proposed.loyalty_number ?? proposed.loyaltyNumber ?? ''),

      pointsPerHundred: Number(proposed.points_per_hundred ?? proposed.pointsPerHundred ?? 0),

      spendThreshold: Number(proposed.spend_threshold ?? proposed.spendThreshold ?? 0),

      offerName: String(proposed.offer_name ?? proposed.offerName ?? ''),

      city: String(proposed.city ?? proposed.city ?? ''),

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
    } as LoyaltyScheme;

    return LoyaltySchemeResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: LoyaltyScheme[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): LoyaltySchemeResponseDTO[] {
    return [
      ...LoyaltySchemeResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(LoyaltySchemeResponseDTO.fromPendingCreate),
    ];
  }
}

export class LoyaltySchemeSummaryDTO {
  id: number;

  customer_name: string;

  tier_name: string;


  constructor(record: LoyaltyScheme) {
    this.id = record.id;

    this.customer_name = record.customerName;

    this.tier_name = record.tierName;

  }

  static fromModel(record: LoyaltyScheme): LoyaltySchemeSummaryDTO {
    return new LoyaltySchemeSummaryDTO(record);
  }

  static fromModels(records: LoyaltyScheme[]): LoyaltySchemeSummaryDTO[] {
    return records.map((record) => LoyaltySchemeSummaryDTO.fromModel(record));
  }
}

