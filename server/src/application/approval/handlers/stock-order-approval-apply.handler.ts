
import { Prisma } from '@prisma/client';
import { StockOrderStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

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

  status?: string;
};

function normalizeStatus(status?: string): StockOrderStatus {
  return status?.toLowerCase() === 'inactive' ? StockOrderStatus.INACTIVE : StockOrderStatus.ACTIVE;
}

/**
 * Applies approved StockOrder mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class StockOrderApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.STOCK_ORDER;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('StockOrder approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): StockOrderApprovalPayload {
    return {

      orderId: (data.order_id as string | undefined) ?? (data.orderId as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      itemName: (data.item_name as string | undefined) ?? (data.itemName as string | undefined),

      quantity: data.quantity as number | undefined,

      itemPrice: (data.item_price as number | undefined) ?? (data.itemPrice as number | undefined),

      orderStatus: (data.order_status as string | undefined) ?? (data.orderStatus as string | undefined),

      paymentMethod: (data.payment_method as string | undefined) ?? (data.paymentMethod as string | undefined),

      reorderLevel: (data.reorder_level as number | undefined) ?? (data.reorderLevel as number | undefined),

      expiryDate: (data.expiry_date as string | undefined) ?? (data.expiryDate as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.orderId) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.itemName) || isMissingRequiredValue(payload.quantity) || isMissingRequiredValue(payload.itemPrice) || isMissingRequiredValue(payload.orderStatus) || isMissingRequiredValue(payload.paymentMethod) || isMissingRequiredValue(payload.reorderLevel) || isMissingRequiredValue(payload.expiryDate)) {
      throw new ApprovalError('StockOrder create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.stockOrder.update({
        where: { id: ctx.entityId },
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


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.stockOrder.create({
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


        status: normalizeStatus(payload.status),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return record.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('StockOrder update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.StockOrderUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.orderId !== undefined) {

      updateData.orderId = payload.orderId;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.itemName !== undefined) {

      updateData.itemName = payload.itemName;

    }

    if (payload.quantity !== undefined) {

      updateData.quantity = payload.quantity;

    }

    if (payload.itemPrice !== undefined) {

      updateData.itemPrice = payload.itemPrice;

    }

    if (payload.orderStatus !== undefined) {

      updateData.orderStatus = payload.orderStatus;

    }

    if (payload.paymentMethod !== undefined) {

      updateData.paymentMethod = payload.paymentMethod;

    }

    if (payload.reorderLevel !== undefined) {

      updateData.reorderLevel = payload.reorderLevel;

    }

    if (payload.expiryDate !== undefined) {

      updateData.expiryDate = payload.expiryDate;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.stockOrder.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('StockOrder delete approval requires entityId');
    }

    await tx.stockOrder.update({
      where: { id: entityId },
      data: {
        ...softDeleteData(),
        ...clearPendingApprovalData(),
        updatedBy: ctx.actorId,
      },
    });

    return entityId;
  }
}

export default new StockOrderApprovalApplyHandler();
