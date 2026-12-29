
import type { RoTypes, Prisma } from '@prisma/client';
import type { RoTypesStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: RoTypesStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * RoTypes Response DTO
 */
export class RoTypesResponseDTO {
  id: number;

  name: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: RoTypes, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;


    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  static fromModel(
    record: RoTypes,
    pendingApproval?: PendingApprovalRowSource | null
  ): RoTypesResponseDTO {
    return new RoTypesResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: RoTypes[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): RoTypesResponseDTO[] {
    return records.map((record) =>
      RoTypesResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): RoTypesResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? proposed.name ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as RoTypes;

    return RoTypesResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: RoTypes[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): RoTypesResponseDTO[] {
    return [
      ...RoTypesResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(RoTypesResponseDTO.fromPendingCreate),
    ];
  }
}

export class RoTypesSummaryDTO {
  id: number;

  name: string;


  constructor(record: RoTypes) {
    this.id = record.id;

    this.name = record.name;

  }

  static fromModel(record: RoTypes): RoTypesSummaryDTO {
    return new RoTypesSummaryDTO(record);
  }

  static fromModels(records: RoTypes[]): RoTypesSummaryDTO[] {
    return records.map((record) => RoTypesSummaryDTO.fromModel(record));
  }
}
