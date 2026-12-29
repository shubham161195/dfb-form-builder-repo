import type { Role } from '@prisma/client';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

/**
 * Role Response DTO
 * Full role representation with approval metadata
 */
export class RoleResponseDTO {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  /**
   * Maps a role model to a response DTO with optional approval context.
   *
   * @param record
   * @param pendingApproval
   */
  constructor(record: Role, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;
    this.name = record.name;
    this.description = record.description;
    this.is_active = record.status;
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status,
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  /** Creates a response DTO from a single role model. */
  static fromModel(record: Role, pendingApproval?: PendingApprovalRowSource | null): RoleResponseDTO {
    return new RoleResponseDTO(record, pendingApproval);
  }

  /** Creates response DTOs from an array of role models. */
  static fromModels(
    records: Role[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): RoleResponseDTO[] {
    return records.map((record) =>
      RoleResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  /** Creates a response DTO from a pending create approval request. */
  static fromPendingCreate(request: PendingApprovalRowSource): RoleResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const syntheticRole = {
      id: request.entityId ?? -request.id,
      name: String(proposed.name ?? ''),
      description: (proposed.description as string | null) ?? null,
      status: false,
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
      createdBy: request.makerId,
      updatedBy: request.makerId,
    } as unknown as Role;

    return RoleResponseDTO.fromModel(syntheticRole, request);
  }

  /** Merges approved roles with pending create requests into response DTOs. */
  static fromModelsWithPendingCreates(
    records: Role[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): RoleResponseDTO[] {
    return [
      ...RoleResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(RoleResponseDTO.fromPendingCreate),
    ];
  }
}

/**
 * Role Summary DTO
 * Lightweight role representation for list and dropdown views
 */
export class RoleSummaryDTO {
  id: number;
  name: string;
  description: string | null;

  /** Maps a role model to a summary DTO. */
  constructor(record: Role) {
    this.id = record.id;
    this.name = record.name;
    this.description = record.description;
  }

  /** Creates a summary DTO from a single role model. */
  static fromModel(record: Role): RoleSummaryDTO {
    return new RoleSummaryDTO(record);
  }

  /** Creates summary DTOs from an array of role models. */
  static fromModels(records: Role[]): RoleSummaryDTO[] {
    return records.map((record) => RoleSummaryDTO.fromModel(record));
  }
}