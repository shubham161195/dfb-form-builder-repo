
import { Prisma } from '@prisma/client';
import { OpsReportStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

function isMissingRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}



type OpsReportApprovalPayload = {

  reportName?: string;

  storeName?: string;

  period?: string;

  preparedBy?: string;

  summary?: string;

  status?: string;
};

function normalizeStatus(status?: string): OpsReportStatus {
  return status?.toLowerCase() === 'inactive' ? OpsReportStatus.INACTIVE : OpsReportStatus.ACTIVE;
}

/**
 * Applies approved OpsReport mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class OpsReportApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.OPS_REPORT;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('OpsReport approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): OpsReportApprovalPayload {
    return {

      reportName: (data.report_name as string | undefined) ?? (data.reportName as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      period: data.period as string | undefined,

      preparedBy: (data.prepared_by as string | undefined) ?? (data.preparedBy as string | undefined),

      summary: data.summary as string | undefined,

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.reportName) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.period) || isMissingRequiredValue(payload.preparedBy) || isMissingRequiredValue(payload.summary)) {
      throw new ApprovalError('OpsReport create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.opsReport.update({
        where: { id: ctx.entityId },
        data: {


          reportName: payload.reportName!,



          storeName: payload.storeName!,



          period: payload.period!,



          preparedBy: payload.preparedBy!,



          summary: payload.summary!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.opsReport.create({
      data: {


        reportName: payload.reportName!,



        storeName: payload.storeName!,



        period: payload.period!,



        preparedBy: payload.preparedBy!,



        summary: payload.summary!,


        status: normalizeStatus(payload.status),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return record.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('OpsReport update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.OpsReportUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.reportName !== undefined) {

      updateData.reportName = payload.reportName;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.period !== undefined) {

      updateData.period = payload.period;

    }

    if (payload.preparedBy !== undefined) {

      updateData.preparedBy = payload.preparedBy;

    }

    if (payload.summary !== undefined) {

      updateData.summary = payload.summary;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.opsReport.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('OpsReport delete approval requires entityId');
    }

    await tx.opsReport.update({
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

export default new OpsReportApprovalApplyHandler();
