
import { StateStatus } from '@application/databases/prisma/sqlite-enums';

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

type StateApprovalPayload = {

  stateName?: string;

  stateCode?: string;

  gstStateCode?: string;

};

function parseStatePayload(data: Record<string, unknown>): StateApprovalPayload {
  return {

    stateName: (data.state_name as string | undefined) ?? (data.stateName as string | undefined),

    stateCode: (data.state_code as string | undefined) ?? (data.stateCode as string | undefined),

    gstStateCode: (data.gst_state_code as string | undefined) ?? (data.gstStateCode as string | undefined),

  };
}

class StatePendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.STATE;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseStatePayload(proposedData);

    if (!payload.stateName || !payload.stateCode || !payload.gstStateCode) {
      throw new ApprovalError('State create payload is missing required fields');
    }

    const created = await prisma.stateMaster.create({
      data: {

        stateName: payload.stateName!,

        stateCode: payload.stateCode!.toUpperCase(),

        gstStateCode: payload.gstStateCode!.toUpperCase(),

        status: StateStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.stateMaster.update({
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
    await prisma.stateMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.stateMaster.update({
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
      await client.stateMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.stateMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.stateMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new StatePendingStorageHandler();
