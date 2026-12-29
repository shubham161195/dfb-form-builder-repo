
import type { BosStore, Prisma } from '@prisma/client';
import type { BosStoreStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: BosStoreStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * BosStore Response DTO
 */
export class BosStoreResponseDTO {
  id: number;

  store_name: string;

  store_id: string;

  delivery_enabled: string;

  kiosk_enabled: string;

  staff_count: number;

  local_vendor: string;

  stock_alert: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: BosStore, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.store_name = record.storeName;

    this.store_id = record.storeId;

    this.delivery_enabled = record.deliveryEnabled;

    this.kiosk_enabled = record.kioskEnabled;

    this.staff_count = record.staffCount;

    this.local_vendor = record.localVendor;

    this.stock_alert = record.stockAlert;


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
    record: BosStore,
    pendingApproval?: PendingApprovalRowSource | null
  ): BosStoreResponseDTO {
    return new BosStoreResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: BosStore[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): BosStoreResponseDTO[] {
    return records.map((record) =>
      BosStoreResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): BosStoreResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      storeId: String(proposed.store_id ?? proposed.storeId ?? ''),

      deliveryEnabled: String(proposed.delivery_enabled ?? proposed.deliveryEnabled ?? ''),

      kioskEnabled: String(proposed.kiosk_enabled ?? proposed.kioskEnabled ?? ''),

      staffCount: Number(proposed.staff_count ?? proposed.staffCount ?? 0),

      localVendor: String(proposed.local_vendor ?? proposed.localVendor ?? ''),

      stockAlert: String(proposed.stock_alert ?? proposed.stockAlert ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as BosStore;

    return BosStoreResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: BosStore[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): BosStoreResponseDTO[] {
    return [
      ...BosStoreResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(BosStoreResponseDTO.fromPendingCreate),
    ];
  }
}

export class BosStoreSummaryDTO {
  id: number;

  store_name: string;


  constructor(record: BosStore) {
    this.id = record.id;

    this.store_name = record.storeName;

  }

  static fromModel(record: BosStore): BosStoreSummaryDTO {
    return new BosStoreSummaryDTO(record);
  }

  static fromModels(records: BosStore[]): BosStoreSummaryDTO[] {
    return records.map((record) => BosStoreSummaryDTO.fromModel(record));
  }
}

