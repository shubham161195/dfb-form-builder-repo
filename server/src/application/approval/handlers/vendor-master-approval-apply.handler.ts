
import { Prisma } from '@prisma/client';
import { VendorMasterStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

type VendorMasterApprovalPayload = {

  name?: string;

  description?: string | null;

  phone1?: string;

  phone2?: string;

  email?: string;

  addess?: string;

  note?: string;

  status?: string;
};

function normalizeStatus(status?: string): VendorMasterStatus {
  return status?.toLowerCase() === 'inactive' ? VendorMasterStatus.INACTIVE : VendorMasterStatus.ACTIVE;
}

/**
 * Applies approved VendorMaster mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class VendorMasterApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.VENDOR_MASTER;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('VendorMaster approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): VendorMasterApprovalPayload {
    return {

      name: data.name as string | undefined,

      description: (data.description as string | null | undefined) ?? (data.description as string | null | undefined) ?? undefined,

      phone1: data.phone1 != null ? String(data.phone1) : undefined,

      phone2: data.phone2 != null ? String(data.phone2) : undefined,

      email: data.email as string | undefined,

      addess: data.addess as string | undefined,

      note: (data.Note as string | undefined) ?? (data.note as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (!payload.name || !payload.phone1 || !payload.phone2 || !payload.email || !payload.addess || !payload.note) {
      throw new ApprovalError('VendorMaster create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.vendorMaster.update({
        where: { id: ctx.entityId },
        data: {

          name: payload.name!,

          description: payload.description!,

          phone1: payload.phone1!,

          phone2: payload.phone2!,

          email: payload.email!.toLowerCase(),

          addess: payload.addess!,

          note: payload.note!,

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.vendorMaster.create({
      data: {

        name: payload.name!,

        description: payload.description!,

        phone1: payload.phone1!,

        phone2: payload.phone2!,

        email: payload.email!.toLowerCase(),

        addess: payload.addess!,

        note: payload.note!,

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
      throw new ApprovalError('VendorMaster update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.VendorMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.name !== undefined) {
      updateData.name = payload.name;
    }

    if (payload.description !== undefined) {
      updateData.description = payload.description;
    }

    if (payload.phone1 !== undefined) {
      updateData.phone1 = payload.phone1;
    }

    if (payload.phone2 !== undefined) {
      updateData.phone2 = payload.phone2;
    }

    if (payload.email !== undefined) {
      updateData.email = payload.email.toLowerCase();
    }

    if (payload.addess !== undefined) {
      updateData.addess = payload.addess;
    }

    if (payload.note !== undefined) {
      updateData.note = payload.note;
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.vendorMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('VendorMaster delete approval requires entityId');
    }

    await tx.vendorMaster.update({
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

export default new VendorMasterApprovalApplyHandler();
