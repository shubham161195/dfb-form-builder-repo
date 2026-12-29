
import { Prisma } from '@prisma/client';
import { ShiftRosterStatus } from '@application/databases/prisma/sqlite-enums';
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



type ShiftRosterApprovalPayload = {

  staffName?: string;

  shiftDay?: string;

  shiftDate?: string;

  startTime?: string;

  endTime?: string;

  storeName?: string;

  status?: string;
};

function normalizeStatus(status?: string): ShiftRosterStatus {
  return status?.toLowerCase() === 'inactive' ? ShiftRosterStatus.INACTIVE : ShiftRosterStatus.ACTIVE;
}

/**
 * Applies approved ShiftRoster mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class ShiftRosterApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.SHIFT_ROSTER;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('ShiftRoster approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): ShiftRosterApprovalPayload {
    return {

      staffName: (data.staff_name as string | undefined) ?? (data.staffName as string | undefined),

      shiftDay: (data.shift_day as string | undefined) ?? (data.shiftDay as string | undefined),

      shiftDate: (data.shift_date as string | undefined) ?? (data.shiftDate as string | undefined),

      startTime: (data.start_time as string | undefined) ?? (data.startTime as string | undefined),

      endTime: (data.end_time as string | undefined) ?? (data.endTime as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.staffName) || isMissingRequiredValue(payload.shiftDay) || isMissingRequiredValue(payload.shiftDate) || isMissingRequiredValue(payload.startTime) || isMissingRequiredValue(payload.endTime) || isMissingRequiredValue(payload.storeName)) {
      throw new ApprovalError('ShiftRoster create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.shiftRoster.update({
        where: { id: ctx.entityId },
        data: {


          staffName: payload.staffName!,



          shiftDay: payload.shiftDay!,



          shiftDate: payload.shiftDate!,



          startTime: payload.startTime!,



          endTime: payload.endTime!,



          storeName: payload.storeName!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.shiftRoster.create({
      data: {


        staffName: payload.staffName!,



        shiftDay: payload.shiftDay!,



        shiftDate: payload.shiftDate!,



        startTime: payload.startTime!,



        endTime: payload.endTime!,



        storeName: payload.storeName!,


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
      throw new ApprovalError('ShiftRoster update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.ShiftRosterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.staffName !== undefined) {

      updateData.staffName = payload.staffName;

    }

    if (payload.shiftDay !== undefined) {

      updateData.shiftDay = payload.shiftDay;

    }

    if (payload.shiftDate !== undefined) {

      updateData.shiftDate = payload.shiftDate;

    }

    if (payload.startTime !== undefined) {

      updateData.startTime = payload.startTime;

    }

    if (payload.endTime !== undefined) {

      updateData.endTime = payload.endTime;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.shiftRoster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('ShiftRoster delete approval requires entityId');
    }

    await tx.shiftRoster.update({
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

export default new ShiftRosterApprovalApplyHandler();
