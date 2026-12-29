
import { ShiftRosterStatus } from '@application/databases/prisma/sqlite-enums';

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



type ShiftRosterApprovalPayload = {

  staffName?: string;

  shiftDay?: string;

  shiftDate?: string;

  startTime?: string;

  endTime?: string;

  storeName?: string;

};

function parseShiftRosterPayload(data: Record<string, unknown>): ShiftRosterApprovalPayload {
  return {

    staffName: (data.staff_name as string | undefined) ?? (data.staffName as string | undefined),

    shiftDay: (data.shift_day as string | undefined) ?? (data.shiftDay as string | undefined),

    shiftDate: (data.shift_date as string | undefined) ?? (data.shiftDate as string | undefined),

    startTime: (data.start_time as string | undefined) ?? (data.startTime as string | undefined),

    endTime: (data.end_time as string | undefined) ?? (data.endTime as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

  };
}

class ShiftRosterPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.SHIFT_ROSTER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseShiftRosterPayload(proposedData);

    if (isMissingRequiredValue(payload.staffName) || isMissingRequiredValue(payload.shiftDay) || isMissingRequiredValue(payload.shiftDate) || isMissingRequiredValue(payload.startTime) || isMissingRequiredValue(payload.endTime) || isMissingRequiredValue(payload.storeName)) {
      throw new ApprovalError('ShiftRoster create payload is missing required fields');
    }

    const created = await prisma.shiftRoster.create({
      data: {

        staffName: payload.staffName!,

        shiftDay: payload.shiftDay!,

        shiftDate: payload.shiftDate!,

        startTime: payload.startTime!,

        endTime: payload.endTime!,

        storeName: payload.storeName!,

        status: ShiftRosterStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.shiftRoster.update({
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
    await prisma.shiftRoster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.shiftRoster.update({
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
      await client.shiftRoster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.shiftRoster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.shiftRoster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new ShiftRosterPendingStorageHandler();
