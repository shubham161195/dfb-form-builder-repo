
import type { ShiftRoster, Prisma } from '@prisma/client';
import type { ShiftRosterStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: ShiftRosterStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * ShiftRoster Response DTO
 */
export class ShiftRosterResponseDTO {
  id: number;

  staff_name: string;

  shift_day: string;

  shift_date: string;

  start_time: string;

  end_time: string;

  store_name: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: ShiftRoster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.staff_name = record.staffName;

    this.shift_day = record.shiftDay;

    this.shift_date = record.shiftDate;

    this.start_time = record.startTime;

    this.end_time = record.endTime;

    this.store_name = record.storeName;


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
    record: ShiftRoster,
    pendingApproval?: PendingApprovalRowSource | null
  ): ShiftRosterResponseDTO {
    return new ShiftRosterResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: ShiftRoster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): ShiftRosterResponseDTO[] {
    return records.map((record) =>
      ShiftRosterResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): ShiftRosterResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      staffName: String(proposed.staff_name ?? proposed.staffName ?? ''),

      shiftDay: String(proposed.shift_day ?? proposed.shiftDay ?? ''),

      shiftDate: String(proposed.shift_date ?? proposed.shiftDate ?? ''),

      startTime: String(proposed.start_time ?? proposed.startTime ?? ''),

      endTime: String(proposed.end_time ?? proposed.endTime ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as ShiftRoster;

    return ShiftRosterResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: ShiftRoster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): ShiftRosterResponseDTO[] {
    return [
      ...ShiftRosterResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(ShiftRosterResponseDTO.fromPendingCreate),
    ];
  }
}

export class ShiftRosterSummaryDTO {
  id: number;

  staff_name: string;

  store_name: string;


  constructor(record: ShiftRoster) {
    this.id = record.id;

    this.staff_name = record.staffName;

    this.store_name = record.storeName;

  }

  static fromModel(record: ShiftRoster): ShiftRosterSummaryDTO {
    return new ShiftRosterSummaryDTO(record);
  }

  static fromModels(records: ShiftRoster[]): ShiftRosterSummaryDTO[] {
    return records.map((record) => ShiftRosterSummaryDTO.fromModel(record));
  }
}

