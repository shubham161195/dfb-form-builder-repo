
import { Prisma } from '@prisma/client';
import { StoreStaffAccountStatus } from '@application/databases/prisma/sqlite-enums';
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



type StoreStaffAccountApprovalPayload = {

  staffName?: string;

  userId?: string;

  roleName?: string;

  storeName?: string;

  phone?: string;

  status?: string;
};

function normalizeStatus(status?: string): StoreStaffAccountStatus {
  return status?.toLowerCase() === 'inactive' ? StoreStaffAccountStatus.INACTIVE : StoreStaffAccountStatus.ACTIVE;
}

/**
 * Applies approved StoreStaffAccount mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class StoreStaffAccountApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.STORE_STAFF_ACCOUNT;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('StoreStaffAccount approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): StoreStaffAccountApprovalPayload {
    return {

      staffName: (data.staff_name as string | undefined) ?? (data.staffName as string | undefined),

      userId: (data.user_id as string | undefined) ?? (data.userId as string | undefined),

      roleName: (data.role_name as string | undefined) ?? (data.roleName as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      phone: data.phone as string | undefined,

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.staffName) || isMissingRequiredValue(payload.userId) || isMissingRequiredValue(payload.roleName) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.phone)) {
      throw new ApprovalError('StoreStaffAccount create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.storeStaffAccount.update({
        where: { id: ctx.entityId },
        data: {


          staffName: payload.staffName!,



          userId: payload.userId!,



          roleName: payload.roleName!,



          storeName: payload.storeName!,



          phone: payload.phone!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.storeStaffAccount.create({
      data: {


        staffName: payload.staffName!,



        userId: payload.userId!,



        roleName: payload.roleName!,



        storeName: payload.storeName!,



        phone: payload.phone!,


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
      throw new ApprovalError('StoreStaffAccount update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.StoreStaffAccountUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.staffName !== undefined) {

      updateData.staffName = payload.staffName;

    }

    if (payload.userId !== undefined) {

      updateData.userId = payload.userId;

    }

    if (payload.roleName !== undefined) {

      updateData.roleName = payload.roleName;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.phone !== undefined) {

      updateData.phone = payload.phone;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.storeStaffAccount.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('StoreStaffAccount delete approval requires entityId');
    }

    await tx.storeStaffAccount.update({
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

export default new StoreStaffAccountApprovalApplyHandler();
