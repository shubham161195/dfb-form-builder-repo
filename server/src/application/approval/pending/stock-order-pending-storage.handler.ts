
import { StockOrderStatus } from '@application/databases/prisma/sqlite-enums';

import {
  ApprovalAction,
  ApprovalEntityType,
  RecordApprovalStatus,
} from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import prisma from '../../databases/prisma/prisma.client';
import type { EntityPendingStorageHandler } from './entity-pending-storage.types';

function isMissingRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}



type StockOrderApprovalPayload = {

  orderId?: string;

  storeName?: string;

  itemName?: string;

  quantity?: number;

  itemPrice?: number;

  orderStatus?: string;

  paymentMethod?: string;

  reorderLevel?: number;

  expiryDate?: string;

};

function parseStockOrderPayload(data: Record<string, unknown>): StockOrderApprovalPayload {
  return {

    orderId: (data.order_id as string | undefined) ?? (data.orderId as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    itemName: (data.item_name as string | undefined) ?? (data.itemName as string | undefined),

    quantity: (data.quantity as number | undefined) ?? (data.quantity as number | undefined),

    itemPrice: (data.item_price as number | undefined) ?? (data.itemPrice as number | undefined),

    orderStatus: (data.order_status as string | undefined) ?? (data.orderStatus as string | undefined),

    paymentMethod: (data.payment_method as string | undefined) ?? (data.paymentMethod as string | undefined),

    reorderLevel: (data.reorder_level as number | undefined) ?? (data.reorderLevel as number | undefined),

    expiryDate: (data.expiry_date as string | undefined) ?? (data.expiryDate as string | undefined),

  };
}

class StockOrderPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.STOCK_ORDER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseStockOrderPayload(proposedData);

    if (isMissingRequiredValue(payload.orderId) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.itemName) || isMissingRequiredValue(payload.quantity) || isMissingRequiredValue(payload.itemPrice) || isMissingRequiredValue(payload.orderStatus) || isMissingRequiredValue(payload.paymentMethod) || isMissingRequiredValue(payload.reorderLevel) || isMissingRequiredValue(payload.expiryDate)) {
      throw new ApprovalError('StockOrder create payload is missing required fields');
    }

    const created = await prisma.stockOrder.create({
      data: {

        orderId: payload.orderId!,

        storeName: payload.storeName!,

        itemName: payload.itemName!,

        quantity: payload.quantity!,

        itemPrice: payload.itemPrice!,

        orderStatus: payload.orderStatus!,

        paymentMethod: payload.paymentMethod!,

        reorderLevel: payload.reorderLevel!,

        expiryDate: payload.expiryDate!,

        status: StockOrderStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.stockOrder.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageUpdate(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    _proposedData: Record<string, unknown>,
    requestId: number
  ): Promise<void> {
    await prisma.stockOrder.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.stockOrder.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async rollbackPending(
    entityId: number,
    action: ApprovalAction,
    tx?: ApprovalTransactionClient
  ): Promise<void> {
    const client = tx ?? prisma;

    if (action === ApprovalAction.CREATE) {
      await client.stockOrder.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.stockOrder.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.stockOrder.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new StockOrderPendingStorageHandler();
