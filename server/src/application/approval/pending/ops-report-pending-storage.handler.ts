
import { OpsReportStatus } from '@application/databases/prisma/sqlite-enums';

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



type OpsReportApprovalPayload = {

  reportName?: string;

  storeName?: string;

  period?: string;

  preparedBy?: string;

  summary?: string;

};

function parseOpsReportPayload(data: Record<string, unknown>): OpsReportApprovalPayload {
  return {

    reportName: (data.report_name as string | undefined) ?? (data.reportName as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    period: (data.period as string | undefined) ?? (data.period as string | undefined),

    preparedBy: (data.prepared_by as string | undefined) ?? (data.preparedBy as string | undefined),

    summary: (data.summary as string | undefined) ?? (data.summary as string | undefined),

  };
}

class OpsReportPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.OPS_REPORT;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseOpsReportPayload(proposedData);

    if (isMissingRequiredValue(payload.reportName) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.period) || isMissingRequiredValue(payload.preparedBy) || isMissingRequiredValue(payload.summary)) {
      throw new ApprovalError('OpsReport create payload is missing required fields');
    }

    const created = await prisma.opsReport.create({
      data: {

        reportName: payload.reportName!,

        storeName: payload.storeName!,

        period: payload.period!,

        preparedBy: payload.preparedBy!,

        summary: payload.summary!,

        status: OpsReportStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.opsReport.update({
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
    await prisma.opsReport.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.opsReport.update({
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
      await client.opsReport.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.opsReport.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.opsReport.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new OpsReportPendingStorageHandler();
