
import { Prisma } from '@prisma/client';
import { BosStoreStatus } from '@application/databases/prisma/sqlite-enums';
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



type BosStoreApprovalPayload = {

  storeName?: string;

  storeId?: string;

  deliveryEnabled?: string;

  kioskEnabled?: string;

  staffCount?: number;

  localVendor?: string;

  stockAlert?: string;

  status?: string;
};

function normalizeStatus(status?: string): BosStoreStatus {
  return status?.toLowerCase() === 'inactive' ? BosStoreStatus.INACTIVE : BosStoreStatus.ACTIVE;
}

/**
 * Applies approved BosStore mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class BosStoreApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.BOS_STORE;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('BosStore approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): BosStoreApprovalPayload {
    return {

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      storeId: (data.store_id as string | undefined) ?? (data.storeId as string | undefined),

      deliveryEnabled: (data.delivery_enabled as string | undefined) ?? (data.deliveryEnabled as string | undefined),

      kioskEnabled: (data.kiosk_enabled as string | undefined) ?? (data.kioskEnabled as string | undefined),

      staffCount: (data.staff_count as number | undefined) ?? (data.staffCount as number | undefined),

      localVendor: (data.local_vendor as string | undefined) ?? (data.localVendor as string | undefined),

      stockAlert: (data.stock_alert as string | undefined) ?? (data.stockAlert as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.storeId) || isMissingRequiredValue(payload.deliveryEnabled) || isMissingRequiredValue(payload.kioskEnabled) || isMissingRequiredValue(payload.staffCount) || isMissingRequiredValue(payload.localVendor) || isMissingRequiredValue(payload.stockAlert)) {
      throw new ApprovalError('BosStore create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.bosStore.update({
        where: { id: ctx.entityId },
        data: {


          storeName: payload.storeName!,



          storeId: payload.storeId!,



          deliveryEnabled: payload.deliveryEnabled!,



          kioskEnabled: payload.kioskEnabled!,



          staffCount: payload.staffCount!,



          localVendor: payload.localVendor!,



          stockAlert: payload.stockAlert!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.bosStore.create({
      data: {


        storeName: payload.storeName!,



        storeId: payload.storeId!,



        deliveryEnabled: payload.deliveryEnabled!,



        kioskEnabled: payload.kioskEnabled!,



        staffCount: payload.staffCount!,



        localVendor: payload.localVendor!,



        stockAlert: payload.stockAlert!,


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
      throw new ApprovalError('BosStore update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.BosStoreUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.storeId !== undefined) {

      updateData.storeId = payload.storeId;

    }

    if (payload.deliveryEnabled !== undefined) {

      updateData.deliveryEnabled = payload.deliveryEnabled;

    }

    if (payload.kioskEnabled !== undefined) {

      updateData.kioskEnabled = payload.kioskEnabled;

    }

    if (payload.staffCount !== undefined) {

      updateData.staffCount = payload.staffCount;

    }

    if (payload.localVendor !== undefined) {

      updateData.localVendor = payload.localVendor;

    }

    if (payload.stockAlert !== undefined) {

      updateData.stockAlert = payload.stockAlert;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.bosStore.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('BosStore delete approval requires entityId');
    }

    await tx.bosStore.update({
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

export default new BosStoreApprovalApplyHandler();
