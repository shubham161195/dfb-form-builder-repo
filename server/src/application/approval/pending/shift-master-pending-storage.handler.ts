
import { ShiftMasterStatus } from '@application/databases/prisma/sqlite-enums';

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

type ShiftMasterApprovalPayload = {

  name?: string;

  starTime?: number;

  endTime?: number;

  branchId?: number | null;

};

function parseShiftMasterPayload(data: Record<string, unknown>): ShiftMasterApprovalPayload {
  return {

    name: (data.name as string | undefined) ?? (data.name as string | undefined),

    starTime: (data.star_time as number | undefined) ?? (data.starTime as number | undefined),

    endTime: (data.end_time as number | undefined) ?? (data.endTime as number | undefined),

    branchId:
      (data.branch_id as number | null | undefined) ??
      (data.branchId as number | null | undefined),

  };
}

class ShiftMasterPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.SHIFT_MASTER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseShiftMasterPayload(proposedData);

    if (!payload.name || !payload.starTime || !payload.endTime) {
      throw new ApprovalError('ShiftMaster create payload is missing required fields');
    }

    const created = await prisma.shiftMaster.create({
      data: {

        name: payload.name!,

        starTime: payload.starTime!,

        endTime: payload.endTime!,

        branchId: payload.branchId ?? null,

        status: ShiftMasterStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.shiftMaster.update({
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
    await prisma.shiftMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.shiftMaster.update({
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
      await client.shiftMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.shiftMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.shiftMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new ShiftMasterPendingStorageHandler();
