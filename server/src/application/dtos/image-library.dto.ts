
import type { ImageLibrary, Prisma } from '@prisma/client';
import type { ImageLibraryStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: ImageLibraryStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * ImageLibrary Response DTO
 */
export class ImageLibraryResponseDTO {
  id: number;

  image: string | null;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: ImageLibrary, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.image = record.image;


    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  static fromModel(
    record: ImageLibrary,
    pendingApproval?: PendingApprovalRowSource | null
  ): ImageLibraryResponseDTO {
    return new ImageLibraryResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: ImageLibrary[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): ImageLibraryResponseDTO[] {
    return records.map((record) =>
      ImageLibraryResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): ImageLibraryResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      image: (proposed.image as string | null) ?? (proposed.image as string | null) ?? null,

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as ImageLibrary;

    return ImageLibraryResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: ImageLibrary[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): ImageLibraryResponseDTO[] {
    return [
      ...ImageLibraryResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(ImageLibraryResponseDTO.fromPendingCreate),
    ];
  }
}

export class ImageLibrarySummaryDTO {
  id: number;


  constructor(record: ImageLibrary) {
    this.id = record.id;

  }

  static fromModel(record: ImageLibrary): ImageLibrarySummaryDTO {
    return new ImageLibrarySummaryDTO(record);
  }

  static fromModels(records: ImageLibrary[]): ImageLibrarySummaryDTO[] {
    return records.map((record) => ImageLibrarySummaryDTO.fromModel(record));
  }
}
