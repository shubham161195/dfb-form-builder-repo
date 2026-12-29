
import { LoyaltySchemeStatus } from '@application/databases/prisma/sqlite-enums';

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



type LoyaltySchemeApprovalPayload = {

  customerName?: string;

  tierName?: string;

  email?: string;

  phone?: string;

  loyaltyNumber?: string;

  pointsPerHundred?: number;

  spendThreshold?: number;

  offerName?: string;

  city?: string;

  startDate?: string;

  endDate?: string;

};

function parseLoyaltySchemePayload(data: Record<string, unknown>): LoyaltySchemeApprovalPayload {
  return {

    customerName: (data.customer_name as string | undefined) ?? (data.customerName as string | undefined),

    tierName: (data.tier_name as string | undefined) ?? (data.tierName as string | undefined),

    email: (data.email as string | undefined) ?? (data.email as string | undefined),

    phone: (data.phone as string | undefined) ?? (data.phone as string | undefined),

    loyaltyNumber: (data.loyalty_number as string | undefined) ?? (data.loyaltyNumber as string | undefined),

    pointsPerHundred: (data.points_per_hundred as number | undefined) ?? (data.pointsPerHundred as number | undefined),

    spendThreshold: (data.spend_threshold as number | undefined) ?? (data.spendThreshold as number | undefined),

    offerName: (data.offer_name as string | undefined) ?? (data.offerName as string | undefined),

    city: (data.city as string | undefined) ?? (data.city as string | undefined),

    startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

    endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

  };
}

class LoyaltySchemePendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.LOYALTY_SCHEME;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseLoyaltySchemePayload(proposedData);

    if (isMissingRequiredValue(payload.customerName) || isMissingRequiredValue(payload.tierName) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.loyaltyNumber) || isMissingRequiredValue(payload.pointsPerHundred) || isMissingRequiredValue(payload.spendThreshold) || isMissingRequiredValue(payload.offerName) || isMissingRequiredValue(payload.city) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate)) {
      throw new ApprovalError('LoyaltyScheme create payload is missing required fields');
    }

    const created = await prisma.loyaltyScheme.create({
      data: {

        customerName: payload.customerName!,

        tierName: payload.tierName!,

        email: payload.email!,

        phone: payload.phone!,

        loyaltyNumber: payload.loyaltyNumber!,

        pointsPerHundred: payload.pointsPerHundred!,

        spendThreshold: payload.spendThreshold!,

        offerName: payload.offerName!,

        city: payload.city!,

        startDate: payload.startDate!,

        endDate: payload.endDate!,

        status: LoyaltySchemeStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.loyaltyScheme.update({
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
    await prisma.loyaltyScheme.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.loyaltyScheme.update({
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
      await client.loyaltyScheme.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.loyaltyScheme.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.loyaltyScheme.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new LoyaltySchemePendingStorageHandler();
