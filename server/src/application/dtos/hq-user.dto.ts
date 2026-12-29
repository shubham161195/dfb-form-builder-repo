
import type { HqUser, Prisma } from '@prisma/client';
import type { HqUserStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: HqUserStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * HqUser Response DTO
 */
export class HqUserResponseDTO {
  id: number;

  full_name: string;

  email: string;

  phone: string;

  role_name: string;

  region: string;

  store_name: string;

  audit_notes: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: HqUser, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.full_name = record.fullName;

    this.email = record.email;

    this.phone = record.phone;

    this.role_name = record.roleName;

    this.region = record.region;

    this.store_name = record.storeName;

    this.audit_notes = record.auditNotes;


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
    record: HqUser,
    pendingApproval?: PendingApprovalRowSource | null
  ): HqUserResponseDTO {
    return new HqUserResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: HqUser[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): HqUserResponseDTO[] {
    return records.map((record) =>
      HqUserResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): HqUserResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      fullName: String(proposed.full_name ?? proposed.fullName ?? ''),

      email: String(proposed.email ?? proposed.email ?? ''),

      phone: String(proposed.phone ?? proposed.phone ?? ''),

      roleName: String(proposed.role_name ?? proposed.roleName ?? ''),

      region: String(proposed.region ?? proposed.region ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      auditNotes: String(proposed.audit_notes ?? proposed.auditNotes ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as HqUser;

    return HqUserResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: HqUser[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): HqUserResponseDTO[] {
    return [
      ...HqUserResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(HqUserResponseDTO.fromPendingCreate),
    ];
  }
}

export class HqUserSummaryDTO {
  id: number;

  full_name: string;

  role_name: string;


  constructor(record: HqUser) {
    this.id = record.id;

    this.full_name = record.fullName;

    this.role_name = record.roleName;

  }

  static fromModel(record: HqUser): HqUserSummaryDTO {
    return new HqUserSummaryDTO(record);
  }

  static fromModels(records: HqUser[]): HqUserSummaryDTO[] {
    return records.map((record) => HqUserSummaryDTO.fromModel(record));
  }
}

