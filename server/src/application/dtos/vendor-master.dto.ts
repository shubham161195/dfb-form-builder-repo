
import type { VendorMaster } from '@prisma/client';
import type { VendorMasterStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: VendorMasterStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * VendorMaster Response DTO
 */
export class VendorMasterResponseDTO {
  id: number;

  name: string;

  description: string | null;

  phone1: string;

  phone2: string;

  email: string;

  addess: string;

  Note: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: VendorMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;

    this.description = record.description;

    this.phone1 = record.phone1;

    this.phone2 = record.phone2;

    this.email = record.email;

    this.addess = record.addess;

    this.Note = record.note;


    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  static fromModel(
    record: VendorMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): VendorMasterResponseDTO {
    return new VendorMasterResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: VendorMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): VendorMasterResponseDTO[] {
    return records.map((record) =>
      VendorMasterResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): VendorMasterResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? proposed.name ?? ''),

      description: (proposed.description as string | null) ?? (proposed.description as string | null) ?? null,

      phone1: String(proposed.phone1 ?? ''),

      phone2: String(proposed.phone2 ?? ''),

      email: String(proposed.email ?? proposed.email ?? ''),

      addess: String(proposed.addess ?? proposed.addess ?? ''),

      note: String(proposed.Note ?? proposed.note ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as VendorMaster;

    return VendorMasterResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: VendorMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): VendorMasterResponseDTO[] {
    return [
      ...VendorMasterResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(VendorMasterResponseDTO.fromPendingCreate),
    ];
  }
}

export class VendorMasterSummaryDTO {
  id: number;

  name: string;


  constructor(record: VendorMaster) {
    this.id = record.id;

    this.name = record.name;

  }

  static fromModel(record: VendorMaster): VendorMasterSummaryDTO {
    return new VendorMasterSummaryDTO(record);
  }

  static fromModels(records: VendorMaster[]): VendorMasterSummaryDTO[] {
    return records.map((record) => VendorMasterSummaryDTO.fromModel(record));
  }
}
