
import type { StoreStaffAccount, Prisma } from '@prisma/client';
import type { StoreStaffAccountStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: StoreStaffAccountStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * StoreStaffAccount Response DTO
 */
export class StoreStaffAccountResponseDTO {
  id: number;

  staff_name: string;

  user_id: string;

  role_name: string;

  store_name: string;

  phone: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: StoreStaffAccount, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.staff_name = record.staffName;

    this.user_id = record.userId;

    this.role_name = record.roleName;

    this.store_name = record.storeName;

    this.phone = record.phone;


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
    record: StoreStaffAccount,
    pendingApproval?: PendingApprovalRowSource | null
  ): StoreStaffAccountResponseDTO {
    return new StoreStaffAccountResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: StoreStaffAccount[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): StoreStaffAccountResponseDTO[] {
    return records.map((record) =>
      StoreStaffAccountResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): StoreStaffAccountResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      staffName: String(proposed.staff_name ?? proposed.staffName ?? ''),

      userId: String(proposed.user_id ?? proposed.userId ?? ''),

      roleName: String(proposed.role_name ?? proposed.roleName ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      phone: String(proposed.phone ?? proposed.phone ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as StoreStaffAccount;

    return StoreStaffAccountResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: StoreStaffAccount[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): StoreStaffAccountResponseDTO[] {
    return [
      ...StoreStaffAccountResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(StoreStaffAccountResponseDTO.fromPendingCreate),
    ];
  }
}

export class StoreStaffAccountSummaryDTO {
  id: number;

  staff_name: string;

  role_name: string;


  constructor(record: StoreStaffAccount) {
    this.id = record.id;

    this.staff_name = record.staffName;

    this.role_name = record.roleName;

  }

  static fromModel(record: StoreStaffAccount): StoreStaffAccountSummaryDTO {
    return new StoreStaffAccountSummaryDTO(record);
  }

  static fromModels(records: StoreStaffAccount[]): StoreStaffAccountSummaryDTO[] {
    return records.map((record) => StoreStaffAccountSummaryDTO.fromModel(record));
  }
}

