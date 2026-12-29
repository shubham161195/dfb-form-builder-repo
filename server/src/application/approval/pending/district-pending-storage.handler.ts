
import { DistrictStatus } from '@application/databases/prisma/sqlite-enums';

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

type DistrictApprovalPayload = {

  districtName?: string;

  stateId?: number | null;

};

function parseDistrictPayload(data: Record<string, unknown>): DistrictApprovalPayload {
  return {

    districtName: (data.district_name as string | undefined) ?? (data.districtName as string | undefined),

    stateId:
      (data.state_id as number | null | undefined) ??
      (data.stateId as number | null | undefined),

  };
}

class DistrictPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.DISTRICT;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseDistrictPayload(proposedData);

    if (!payload.districtName) {
      throw new ApprovalError('District create payload is missing required fields');
    }

    const created = await prisma.districtMaster.create({
      data: {

        districtName: payload.districtName!,

        stateId: payload.stateId ?? null,

        status: DistrictStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.districtMaster.update({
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
    await prisma.districtMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.districtMaster.update({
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
      await client.districtMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.districtMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.districtMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new DistrictPendingStorageHandler();
