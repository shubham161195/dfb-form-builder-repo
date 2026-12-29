import { hashPassword } from '@application/helpers/password.helper';
import { Prisma } from '@prisma/client';
import { UserStatus } from '@application/databases/prisma/sqlite-enums';
import type {
  ApprovalApplyContext,
  UserApprovalPayload,
} from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

class UserApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.USER;

  private optionalNumber(value: unknown): number | undefined {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
  }

  private parsePayload(data: Record<string, unknown>): UserApprovalPayload {
    const branchIdsRaw = data.branch_ids ?? data.branchIds;
    const mobileNo2 = data.mobile_no2 !== undefined ? data.mobile_no2 : data.mobileNo2;
    const photoId = data.photo_id !== undefined ? data.photo_id : data.photoId;
    const shiftId = data.shift_id !== undefined ? data.shift_id : data.shiftId;
    let branch_ids: number[] | undefined;

    if (branchIdsRaw !== undefined && branchIdsRaw !== null) {
      branch_ids = (Array.isArray(branchIdsRaw) ? branchIdsRaw : [branchIdsRaw])
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0);
    }

    return {
      name: data.name as string | undefined,
      email: data.email as string | undefined,
      password: data.password as string | undefined,
      mobile: (data.mobile as string | null | undefined) ?? undefined,
      mobile_no2: mobileNo2 === null ? null : (mobileNo2 as string | undefined),
      remarks: data.remarks === null ? null : (data.remarks as string | undefined),
      photo_id: photoId === null ? null : this.optionalNumber(photoId),
      role_id: this.optionalNumber(data.role_id ?? data.roleId),
      shift_id: shiftId === null ? null : this.optionalNumber(shiftId),
      branch_ids,
      status: data.status as string | undefined,
    };
  }

  private async syncBranchAssignments(
    entityId: number,
    branchIds: number[] | undefined,
    tx: ApprovalTransactionClient
  ): Promise<void> {
    if (branchIds === undefined) {
      return;
    }

    await tx.userBranch.deleteMany({ where: { userId: entityId } });
    if (branchIds.length > 0) {
      await tx.userBranch.createMany({
        data: branchIds.map((branchId) => ({ userId: entityId, branchId })),
      });
    }
  }

  /**
   * Append a user↔shift assignment history row when a primary shift is set.
   * Duplicates are allowed so each assignment is recorded.
   */
  private async recordShiftHistory(
    entityId: number,
    shiftId: number | null | undefined,
    actorId: number,
    tx: ApprovalTransactionClient
  ): Promise<void> {
    if (shiftId === undefined || shiftId === null) {
      return;
    }

    await tx.userShift.create({
      data: {
        userId: entityId,
        shiftId,
        createdBy: actorId,
        updatedBy: actorId,
      },
    });
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const payload = this.parsePayload(ctx.proposedData);
    if (!payload.name || !payload.email || !payload.password) {
      throw new ApprovalError('User create payload requires name, email, and password');
    }

    const branchIds = payload.branch_ids ?? [];

    if (ctx.entityId) {
      await tx.userMaster.update({
        where: { id: ctx.entityId },
        data: {
          name: payload.name,
          email: payload.email.toLowerCase(),
          mobile: payload.mobile ?? null,
          mobileNo2: payload.mobile_no2 ?? null,
          remarks: payload.remarks ?? null,
          photoId: payload.photo_id ?? null,
          status: UserStatus.ACTIVE,
          roleId: payload.role_id ?? null,
          shiftId: payload.shift_id ?? null,
          branchId: branchIds[0] ?? null,
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });

      await this.syncBranchAssignments(ctx.entityId, branchIds, tx);
      await this.recordShiftHistory(ctx.entityId, payload.shift_id, ctx.actorId, tx);
      return ctx.entityId;
    }

    const hashedPassword = await hashPassword(payload.password);
    const user = await tx.userMaster.create({
      data: {
        name: payload.name,
        email: payload.email.toLowerCase(),
        password: hashedPassword,
        mobile: payload.mobile ?? null,
        mobileNo2: payload.mobile_no2 ?? null,
        remarks: payload.remarks ?? null,
        photoId: payload.photo_id ?? null,
        status: UserStatus.ACTIVE,
        roleId: payload.role_id ?? null,
        shiftId: payload.shift_id ?? null,
        branchId: branchIds[0] ?? null,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    if (branchIds.length > 0) {
      await tx.userBranch.createMany({
        data: branchIds.map((branchId) => ({ userId: user.id, branchId })),
      });
    }

    await this.recordShiftHistory(user.id, payload.shift_id, ctx.actorId, tx);
    return user.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('User update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.UserMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };

    if (payload.name !== undefined) {
      updateData.name = payload.name;
    }
    if (payload.email !== undefined) {
      updateData.email = payload.email.toLowerCase();
    }
    if (payload.mobile !== undefined) {
      updateData.mobile = payload.mobile;
    }
    if (payload.mobile_no2 !== undefined) {
      updateData.mobileNo2 = payload.mobile_no2;
    }
    if (payload.remarks !== undefined) {
      updateData.remarks = payload.remarks;
    }
    if (payload.photo_id !== undefined) {
      updateData.photoId = payload.photo_id;
    }
    if (payload.role_id !== undefined) {
      updateData.roleId = payload.role_id;
    }
    if (payload.shift_id !== undefined) {
      updateData.shiftId = payload.shift_id;
    }
    if (payload.branch_ids !== undefined) {
      updateData.branchId = payload.branch_ids[0] ?? null;
    }
    if (payload.status !== undefined) {
      updateData.status = payload.status.toUpperCase() as UserStatus;
    }

    await tx.userMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    await this.syncBranchAssignments(entityId, payload.branch_ids, tx);
    await this.recordShiftHistory(entityId, payload.shift_id, ctx.actorId, tx);
    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('User delete approval requires entityId');
    }

    await tx.userMaster.update({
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

export default new UserApprovalApplyHandler();
