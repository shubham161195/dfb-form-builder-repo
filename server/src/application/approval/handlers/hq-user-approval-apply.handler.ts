
import { Prisma } from '@prisma/client';
import { HqUserStatus } from '@application/databases/prisma/sqlite-enums';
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



type HqUserApprovalPayload = {

  fullName?: string;

  email?: string;

  phone?: string;

  roleName?: string;

  region?: string;

  storeName?: string;

  auditNotes?: string;

  status?: string;
};

function normalizeStatus(status?: string): HqUserStatus {
  return status?.toLowerCase() === 'inactive' ? HqUserStatus.INACTIVE : HqUserStatus.ACTIVE;
}

/**
 * Applies approved HqUser mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class HqUserApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.HQ_USER;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('HqUser approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): HqUserApprovalPayload {
    return {

      fullName: (data.full_name as string | undefined) ?? (data.fullName as string | undefined),

      email: data.email as string | undefined,

      phone: data.phone as string | undefined,

      roleName: (data.role_name as string | undefined) ?? (data.roleName as string | undefined),

      region: data.region as string | undefined,

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      auditNotes: (data.audit_notes as string | undefined) ?? (data.auditNotes as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.fullName) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.roleName) || isMissingRequiredValue(payload.region) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.auditNotes)) {
      throw new ApprovalError('HqUser create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.hqUser.update({
        where: { id: ctx.entityId },
        data: {


          fullName: payload.fullName!,



          // ***** Start Form Builder Testing_5_11 *****
          email: payload.email!.toLowerCase(),
          // **** End Form Builder Testing_5_11 ****



          phone: payload.phone!,



          roleName: payload.roleName!,



          region: payload.region!,



          storeName: payload.storeName!,



          auditNotes: payload.auditNotes!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.hqUser.create({
      data: {


        fullName: payload.fullName!,



        // ***** Start Form Builder Testing_5_11 *****
        email: payload.email!.toLowerCase(),
        // **** End Form Builder Testing_5_11 ****



        phone: payload.phone!,



        roleName: payload.roleName!,



        region: payload.region!,



        storeName: payload.storeName!,



        auditNotes: payload.auditNotes!,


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
      throw new ApprovalError('HqUser update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.HqUserUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.fullName !== undefined) {

      updateData.fullName = payload.fullName;

    }

    if (payload.email !== undefined) {

      // ***** Start Form Builder Testing_5_11 *****
      updateData.email = payload.email!.toLowerCase();
      // **** End Form Builder Testing_5_11 ****

    }

    if (payload.phone !== undefined) {

      updateData.phone = payload.phone;

    }

    if (payload.roleName !== undefined) {

      updateData.roleName = payload.roleName;

    }

    if (payload.region !== undefined) {

      updateData.region = payload.region;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.auditNotes !== undefined) {

      updateData.auditNotes = payload.auditNotes;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.hqUser.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('HqUser delete approval requires entityId');
    }

    await tx.hqUser.update({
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

export default new HqUserApprovalApplyHandler();
