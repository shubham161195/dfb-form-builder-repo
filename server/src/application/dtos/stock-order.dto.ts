
import type { StockOrder, Prisma } from '@prisma/client';
import type { StockOrderStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: StockOrderStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * StockOrder Response DTO
 */
export class StockOrderResponseDTO {
  id: number;

  order_id: string;

  store_name: string;

  item_name: string;

  quantity: number;

  item_price: number;

  order_status: string;

  payment_method: string;

  reorder_level: number;

  expiry_date: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: StockOrder, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.order_id = record.orderId;

    this.store_name = record.storeName;

    this.item_name = record.itemName;

    this.quantity = record.quantity;

    this.item_price = record.itemPrice;

    this.order_status = record.orderStatus;

    this.payment_method = record.paymentMethod;

    this.reorder_level = record.reorderLevel;

    this.expiry_date = record.expiryDate;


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
    record: StockOrder,
    pendingApproval?: PendingApprovalRowSource | null
  ): StockOrderResponseDTO {
    return new StockOrderResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: StockOrder[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): StockOrderResponseDTO[] {
    return records.map((record) =>
      StockOrderResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): StockOrderResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      orderId: String(proposed.order_id ?? proposed.orderId ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      itemName: String(proposed.item_name ?? proposed.itemName ?? ''),

      quantity: Number(proposed.quantity ?? proposed.quantity ?? 0),

      itemPrice: Number(proposed.item_price ?? proposed.itemPrice ?? 0),

      orderStatus: String(proposed.order_status ?? proposed.orderStatus ?? ''),

      paymentMethod: String(proposed.payment_method ?? proposed.paymentMethod ?? ''),

      reorderLevel: Number(proposed.reorder_level ?? proposed.reorderLevel ?? 0),

      expiryDate: String(proposed.expiry_date ?? proposed.expiryDate ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as StockOrder;

    return StockOrderResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: StockOrder[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): StockOrderResponseDTO[] {
    return [
      ...StockOrderResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(StockOrderResponseDTO.fromPendingCreate),
    ];
  }
}

export class StockOrderSummaryDTO {
  id: number;

  store_name: string;

  item_name: string;


  constructor(record: StockOrder) {
    this.id = record.id;

    this.store_name = record.storeName;

    this.item_name = record.itemName;

  }

  static fromModel(record: StockOrder): StockOrderSummaryDTO {
    return new StockOrderSummaryDTO(record);
  }

  static fromModels(records: StockOrder[]): StockOrderSummaryDTO[] {
    return records.map((record) => StockOrderSummaryDTO.fromModel(record));
  }
}

