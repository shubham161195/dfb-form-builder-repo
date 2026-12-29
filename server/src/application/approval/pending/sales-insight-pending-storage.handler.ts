
import { SalesInsightStatus } from '@application/databases/prisma/sqlite-enums';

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



type SalesInsightApprovalPayload = {

  reportName?: string;

  storeName?: string;

  productName?: string;

  period?: string;

  salesAmount?: number;

  mailerNote?: string;

};

function parseSalesInsightPayload(data: Record<string, unknown>): SalesInsightApprovalPayload {
  return {

    reportName: (data.report_name as string | undefined) ?? (data.reportName as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    productName: (data.product_name as string | undefined) ?? (data.productName as string | undefined),

    period: (data.period as string | undefined) ?? (data.period as string | undefined),

    salesAmount: (data.sales_amount as number | undefined) ?? (data.salesAmount as number | undefined),

    mailerNote: (data.mailer_note as string | undefined) ?? (data.mailerNote as string | undefined),

  };
}

class SalesInsightPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.SALES_INSIGHT;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseSalesInsightPayload(proposedData);

    if (isMissingRequiredValue(payload.reportName) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.productName) || isMissingRequiredValue(payload.period) || isMissingRequiredValue(payload.salesAmount) || isMissingRequiredValue(payload.mailerNote)) {
      throw new ApprovalError('SalesInsight create payload is missing required fields');
    }

    const created = await prisma.salesInsight.create({
      data: {

        reportName: payload.reportName!,

        storeName: payload.storeName!,

        productName: payload.productName!,

        period: payload.period!,

        salesAmount: payload.salesAmount!,

        mailerNote: payload.mailerNote!,

        status: SalesInsightStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.salesInsight.update({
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
    await prisma.salesInsight.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.salesInsight.update({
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
      await client.salesInsight.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.salesInsight.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.salesInsight.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new SalesInsightPendingStorageHandler();
