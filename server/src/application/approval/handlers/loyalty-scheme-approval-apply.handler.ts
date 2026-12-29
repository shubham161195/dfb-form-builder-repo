
import { Prisma } from '@prisma/client';
import { LoyaltySchemeStatus } from '@application/databases/prisma/sqlite-enums';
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

  status?: string;
};

function normalizeStatus(status?: string): LoyaltySchemeStatus {
  return status?.toLowerCase() === 'inactive' ? LoyaltySchemeStatus.INACTIVE : LoyaltySchemeStatus.ACTIVE;
}

/**
 * Applies approved LoyaltyScheme mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class LoyaltySchemeApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.LOYALTY_SCHEME;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('LoyaltyScheme approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): LoyaltySchemeApprovalPayload {
    return {

      customerName: (data.customer_name as string | undefined) ?? (data.customerName as string | undefined),

      tierName: (data.tier_name as string | undefined) ?? (data.tierName as string | undefined),

      email: data.email as string | undefined,

      phone: data.phone as string | undefined,

      loyaltyNumber: (data.loyalty_number as string | undefined) ?? (data.loyaltyNumber as string | undefined),

      pointsPerHundred: (data.points_per_hundred as number | undefined) ?? (data.pointsPerHundred as number | undefined),

      spendThreshold: (data.spend_threshold as number | undefined) ?? (data.spendThreshold as number | undefined),

      offerName: (data.offer_name as string | undefined) ?? (data.offerName as string | undefined),

      city: data.city as string | undefined,

      startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

      endDate: (data.end_date as string | undefined) ?? (data.endDate as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.customerName) || isMissingRequiredValue(payload.tierName) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.loyaltyNumber) || isMissingRequiredValue(payload.pointsPerHundred) || isMissingRequiredValue(payload.spendThreshold) || isMissingRequiredValue(payload.offerName) || isMissingRequiredValue(payload.city) || isMissingRequiredValue(payload.startDate) || isMissingRequiredValue(payload.endDate)) {
      throw new ApprovalError('LoyaltyScheme create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.loyaltyScheme.update({
        where: { id: ctx.entityId },
        data: {


          customerName: payload.customerName!,



          tierName: payload.tierName!,



          // ***** Start Form Builder Testing_5_11 *****
          email: payload.email!.toLowerCase(),
          // **** End Form Builder Testing_5_11 ****



          phone: payload.phone!,



          loyaltyNumber: payload.loyaltyNumber!,



          pointsPerHundred: payload.pointsPerHundred!,



          spendThreshold: payload.spendThreshold!,



          offerName: payload.offerName!,



          city: payload.city!,



          startDate: payload.startDate!,



          endDate: payload.endDate!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.loyaltyScheme.create({
      data: {


        customerName: payload.customerName!,



        tierName: payload.tierName!,



        // ***** Start Form Builder Testing_5_11 *****
        email: payload.email!.toLowerCase(),
        // **** End Form Builder Testing_5_11 ****



        phone: payload.phone!,



        loyaltyNumber: payload.loyaltyNumber!,



        pointsPerHundred: payload.pointsPerHundred!,



        spendThreshold: payload.spendThreshold!,



        offerName: payload.offerName!,



        city: payload.city!,



        startDate: payload.startDate!,



        endDate: payload.endDate!,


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
      throw new ApprovalError('LoyaltyScheme update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.LoyaltySchemeUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.customerName !== undefined) {

      updateData.customerName = payload.customerName;

    }

    if (payload.tierName !== undefined) {

      updateData.tierName = payload.tierName;

    }

    if (payload.email !== undefined) {

      // ***** Start Form Builder Testing_5_11 *****
      updateData.email = payload.email!.toLowerCase();
      // **** End Form Builder Testing_5_11 ****

    }

    if (payload.phone !== undefined) {

      updateData.phone = payload.phone;

    }

    if (payload.loyaltyNumber !== undefined) {

      updateData.loyaltyNumber = payload.loyaltyNumber;

    }

    if (payload.pointsPerHundred !== undefined) {

      updateData.pointsPerHundred = payload.pointsPerHundred;

    }

    if (payload.spendThreshold !== undefined) {

      updateData.spendThreshold = payload.spendThreshold;

    }

    if (payload.offerName !== undefined) {

      updateData.offerName = payload.offerName;

    }

    if (payload.city !== undefined) {

      updateData.city = payload.city;

    }

    if (payload.startDate !== undefined) {

      updateData.startDate = payload.startDate;

    }

    if (payload.endDate !== undefined) {

      updateData.endDate = payload.endDate;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.loyaltyScheme.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('LoyaltyScheme delete approval requires entityId');
    }

    await tx.loyaltyScheme.update({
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

export default new LoyaltySchemeApprovalApplyHandler();
