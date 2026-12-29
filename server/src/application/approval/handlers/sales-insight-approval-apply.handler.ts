
import { Prisma } from '@prisma/client';
import { SalesInsightStatus } from '@application/databases/prisma/sqlite-enums';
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



type SalesInsightApprovalPayload = {

  reportName?: string;

  storeName?: string;

  productName?: string;

  period?: string;

  salesAmount?: number;

  mailerNote?: string;

  status?: string;
};

function normalizeStatus(status?: string): SalesInsightStatus {
  return status?.toLowerCase() === 'inactive' ? SalesInsightStatus.INACTIVE : SalesInsightStatus.ACTIVE;
}

/**
 * Applies approved SalesInsight mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class SalesInsightApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.SALES_INSIGHT;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('SalesInsight approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): SalesInsightApprovalPayload {
    return {

      reportName: (data.report_name as string | undefined) ?? (data.reportName as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      productName: (data.product_name as string | undefined) ?? (data.productName as string | undefined),

      period: data.period as string | undefined,

      salesAmount: (data.sales_amount as number | undefined) ?? (data.salesAmount as number | undefined),

      mailerNote: (data.mailer_note as string | undefined) ?? (data.mailerNote as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.reportName) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.productName) || isMissingRequiredValue(payload.period) || isMissingRequiredValue(payload.salesAmount) || isMissingRequiredValue(payload.mailerNote)) {
      throw new ApprovalError('SalesInsight create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.salesInsight.update({
        where: { id: ctx.entityId },
        data: {


          reportName: payload.reportName!,



          storeName: payload.storeName!,



          productName: payload.productName!,



          period: payload.period!,



          salesAmount: payload.salesAmount!,



          mailerNote: payload.mailerNote!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.salesInsight.create({
      data: {


        reportName: payload.reportName!,



        storeName: payload.storeName!,



        productName: payload.productName!,



        period: payload.period!,



        salesAmount: payload.salesAmount!,



        mailerNote: payload.mailerNote!,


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
      throw new ApprovalError('SalesInsight update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.SalesInsightUncheckedUpdateInput = {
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

    if (payload.productName !== undefined) {

      updateData.productName = payload.productName;

    }

    if (payload.period !== undefined) {

      updateData.period = payload.period;

    }

    if (payload.salesAmount !== undefined) {

      updateData.salesAmount = payload.salesAmount;

    }

    if (payload.mailerNote !== undefined) {

      updateData.mailerNote = payload.mailerNote;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.salesInsight.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('SalesInsight delete approval requires entityId');
    }

    await tx.salesInsight.update({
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

export default new SalesInsightApprovalApplyHandler();
