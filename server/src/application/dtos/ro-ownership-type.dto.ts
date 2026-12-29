
import type { RoOwnershipType, Prisma } from '@prisma/client';
import type { RoOwnershipTypeStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: RoOwnershipTypeStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * RoOwnershipType Response DTO
 */
export class RoOwnershipTypeResponseDTO {
  id: number;

  name: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: RoOwnershipType, pendingApproval?: PendingApprovalRowSource | null) {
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
    record: RoOwnershipType,
    pendingApproval?: PendingApprovalRowSource | null
  ): RoOwnershipTypeResponseDTO {
    return new RoOwnershipTypeResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: RoOwnershipType[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): RoOwnershipTypeResponseDTO[] {
    return records.map((record) =>
      RoOwnershipTypeResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): RoOwnershipTypeResponseDTO {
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
    } as unknown as RoOwnershipType;

    return RoOwnershipTypeResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: RoOwnershipType[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): RoOwnershipTypeResponseDTO[] {
    return [
      ...RoOwnershipTypeResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(RoOwnershipTypeResponseDTO.fromPendingCreate),
    ];
  }
}

export class RoOwnershipTypeSummaryDTO {
  id: number;

  name: string;


  constructor(record: RoOwnershipType) {
    this.id = record.id;

    this.name = record.name;

  }

  static fromModel(record: RoOwnershipType): RoOwnershipTypeSummaryDTO {
    return new RoOwnershipTypeSummaryDTO(record);
  }

  static fromModels(records: RoOwnershipType[]): RoOwnershipTypeSummaryDTO[] {
    return records.map((record) => RoOwnershipTypeSummaryDTO.fromModel(record));
  }
}
