
import { LocalCampaignStatus } from '@application/databases/prisma/sqlite-enums';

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



type LocalCampaignApprovalPayload = {

  offerName?: string;

  offerType?: string;

  storeName?: string;

  startDate?: string;

  endDate?: string;

};

function parseLocalCampaignPayload(data: Record<string, unknown>): LocalCampaignApprovalPayload {
  return {

    offerName: (data.offer_name as string | undefined) ?? (data.offerName as string | undefined),

    offerType: (data.offer_type as string | undefined) ?? (data.offerType as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

    endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

  };
}

class LocalCampaignPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.LOCAL_CAMPAIGN;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseLocalCampaignPayload(proposedData);

    if (isMissingRequiredValue(payload.offerName) || isMissingRequiredValue(payload.offerType) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate)) {
      throw new ApprovalError('LocalCampaign create payload is missing required fields');
    }

    const created = await prisma.localCampaign.create({
      data: {

        offerName: payload.offerName!,

        offerType: payload.offerType!,

        storeName: payload.storeName!,

        startDate: payload.startDate!,

        endDate: payload.endDate!,

        status: LocalCampaignStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.localCampaign.update({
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
    await prisma.localCampaign.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.localCampaign.update({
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
      await client.localCampaign.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.localCampaign.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.localCampaign.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new LocalCampaignPendingStorageHandler();
