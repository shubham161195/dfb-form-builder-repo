import type { Material } from '@prisma/client';
import type { MaterialStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: MaterialStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * Material Response DTO
 */
export class MaterialResponseDTO {
  id: number;

  name: string;

  image_id: number | null;

  image: {
    id: number;
    image: string | null;
  } | null;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: Material, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;

    this.image_id = record.imageId;

    const _image = (record as any).image;
    this.image = _image
      ? {
          id: _image.id,
          image: _image.image ?? null,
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
    record: Material,
    pendingApproval?: PendingApprovalRowSource | null
  ): MaterialResponseDTO {
    return new MaterialResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: Material[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): MaterialResponseDTO[] {
    return records.map((record) =>
      MaterialResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): MaterialResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? proposed.name ?? ''),

      imageId: Number(proposed.image_id ?? proposed.imageId ?? 0),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as Material;

    return MaterialResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: Material[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): MaterialResponseDTO[] {
    return [
      ...MaterialResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(MaterialResponseDTO.fromPendingCreate),
    ];
  }
}

export class MaterialSummaryDTO {
  id: number;

  name: string;

  constructor(record: Material) {
    this.id = record.id;

    this.name = record.name;
  }

  static fromModel(record: Material): MaterialSummaryDTO {
    return new MaterialSummaryDTO(record);
  }

  static fromModels(records: Material[]): MaterialSummaryDTO[] {
    return records.map((record) => MaterialSummaryDTO.fromModel(record));
  }
}