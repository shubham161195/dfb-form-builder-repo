
import type { MenuCardMaster, Prisma } from '@prisma/client';
import type { MenuCardStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: MenuCardStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * MenuCard Response DTO
 */
export class MenuCardResponseDTO {
  id: number;

  name: string;

  menu_card: Prisma.JsonValue | null;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  constructor(record: MenuCardMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;

    this.menu_card = record.menuCard;


    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  static fromModel(
    record: MenuCardMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): MenuCardResponseDTO {
    return new MenuCardResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: MenuCardMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): MenuCardResponseDTO[] {
    return records.map((record) =>
      MenuCardResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): MenuCardResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? proposed.name ?? ''),

      menuCard: (proposed.menu_card as Prisma.JsonValue | null) ?? (proposed.menuCard as Prisma.JsonValue | null) ?? null,

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as MenuCardMaster;

    return MenuCardResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: MenuCardMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): MenuCardResponseDTO[] {
    return [
      ...MenuCardResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(MenuCardResponseDTO.fromPendingCreate),
    ];
  }
}

export class MenuCardSummaryDTO {
  id: number;

  name: string;


  constructor(record: MenuCardMaster) {
    this.id = record.id;

    this.name = record.name;

  }

  static fromModel(record: MenuCardMaster): MenuCardSummaryDTO {
    return new MenuCardSummaryDTO(record);
  }

  static fromModels(records: MenuCardMaster[]): MenuCardSummaryDTO[] {
    return records.map((record) => MenuCardSummaryDTO.fromModel(record));
  }
}
