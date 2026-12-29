import { hashPassword } from '@application/helpers/password.helper';
import { UserStatus } from '@application/databases/prisma/sqlite-enums';

import { ApprovalAction, ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import prisma from '../../databases/prisma/prisma.client';
import type { EntityPendingStorageHandler } from './entity-pending-storage.types';

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseUserPayload(data: Record<string, unknown>) {
  const mobileNo2 = data.mobile_no2 !== undefined ? data.mobile_no2 : data.mobileNo2;
  const photoId = data.photo_id !== undefined ? data.photo_id : data.photoId;
  const branchIdsRaw = data.branch_ids ?? data.branchIds;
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
    photo_id: photoId === null ? null : optionalNumber(photoId),
    role_id: optionalNumber(data.role_id ?? data.roleId),
    shift_id: optionalNumber(data.shift_id ?? data.shiftId),
    branch_ids,
  };
}

class UserPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.USER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseUserPayload(proposedData);
    if (!payload.name || !payload.email || !payload.password) {
      throw new ApprovalError('User create payload requires name, email, and password');
    }

    const hashedPassword = await hashPassword(payload.password);
    const created = await prisma.userMaster.create({
      data: {
        name: payload.name,
        email: payload.email.toLowerCase(),
        password: hashedPassword,
        mobile: payload.mobile ?? null,
        mobileNo2: payload.mobile_no2 ?? null,
        remarks: payload.remarks ?? null,
        photoId: payload.photo_id ?? null,
        status: UserStatus.INACTIVE,
        roleId: payload.role_id ?? null,
        shiftId: payload.shift_id ?? null,
        branchId: payload.branch_ids?.[0] ?? null,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.userMaster.update({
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
    await prisma.userMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.userMaster.update({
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
      await client.userMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.userMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.userMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new UserPendingStorageHandler();
