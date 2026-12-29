
import type { ShiftMaster, Prisma } from '@prisma/client';
import type { ShiftMasterStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: ShiftMasterStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * ShiftMaster Response DTO
 */
export class ShiftMasterResponseDTO {
  id: number;

  name: string;

  star_time: number;

  end_time: number;

  branch_id: number | null;


  branch: {
    id: number;
    branch_name?: string;
    branch_code?: string;
  } | null;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: ShiftMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;

    this.star_time = record.starTime;

    this.end_time = record.endTime;

    this.branch_id = record.branchId;


    const _branch = (record as any).branch;
    this.branch = _branch
      ? {
          id: _branch.id,
          branch_name: _branch.branchName,
          branch_code: _branch.branchCode,
        }
      : null;

    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  static fromModel(
    record: ShiftMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): ShiftMasterResponseDTO {
    return new ShiftMasterResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: ShiftMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): ShiftMasterResponseDTO[] {
    return records.map((record) =>
      ShiftMasterResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): ShiftMasterResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? proposed.name ?? ''),

      starTime: Number(proposed.star_time ?? proposed.starTime ?? 0),

      endTime: Number(proposed.end_time ?? proposed.endTime ?? 0),

      branchId: Number(proposed.branch_id ?? proposed.branchId ?? 0),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as ShiftMaster;

    return ShiftMasterResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: ShiftMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): ShiftMasterResponseDTO[] {
    return [
      ...ShiftMasterResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(ShiftMasterResponseDTO.fromPendingCreate),
    ];
  }
}

export class ShiftMasterSummaryDTO {
  id: number;

  name: string;


  constructor(record: ShiftMaster) {
    this.id = record.id;

    this.name = record.name;

  }

  static fromModel(record: ShiftMaster): ShiftMasterSummaryDTO {
    return new ShiftMasterSummaryDTO(record);
  }

  static fromModels(records: ShiftMaster[]): ShiftMasterSummaryDTO[] {
    return records.map((record) => ShiftMasterSummaryDTO.fromModel(record));
  }
}
