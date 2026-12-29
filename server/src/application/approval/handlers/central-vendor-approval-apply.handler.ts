
import { Prisma } from '@prisma/client';
import { CentralVendorStatus } from '@application/databases/prisma/sqlite-enums';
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



type CentralVendorApprovalPayload = {

  vendorName?: string;

  vendorId?: string;

  contactPerson?: string;

  email?: string;

  phone?: string;

  gstNumber?: string;

  bankAccount?: string;

  address?: string;

  complianceDocument?: string;

  contractReference?: string;

  skuMapping?: string;

  status?: string;
};

function normalizeStatus(status?: string): CentralVendorStatus {
  return status?.toLowerCase() === 'inactive' ? CentralVendorStatus.INACTIVE : CentralVendorStatus.ACTIVE;
}

/**
 * Applies approved CentralVendor mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class CentralVendorApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.CENTRAL_VENDOR;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('CentralVendor approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): CentralVendorApprovalPayload {
    return {

      vendorName: (data.vendor_name as string | undefined) ?? (data.vendorName as string | undefined),

      vendorId: (data.vendor_id as string | undefined) ?? (data.vendorId as string | undefined),

      contactPerson: (data.contact_person as string | undefined) ?? (data.contactPerson as string | undefined),

      email: data.email as string | undefined,

      phone: data.phone as string | undefined,

      gstNumber: (data.gst_number as string | undefined) ?? (data.gstNumber as string | undefined),

      bankAccount: (data.bank_account as string | undefined) ?? (data.bankAccount as string | undefined),

      address: (data.address as string | null | undefined) ?? (data.address as string | null | undefined) ?? undefined,

      complianceDocument: (data.compliance_document as string | undefined) ?? (data.complianceDocument as string | undefined),

      contractReference: (data.contract_reference as string | undefined) ?? (data.contractReference as string | undefined),

      skuMapping: (data.sku_mapping as string | undefined) ?? (data.skuMapping as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.vendorName) || isMissingRequiredValue(payload.vendorId) || isMissingRequiredValue(payload.contactPerson) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.gstNumber) || isMissingRequiredValue(payload.bankAccount) || isMissingRequiredValue(payload.address) || isMissingRequiredValue(payload.complianceDocument) || isMissingRequiredValue(payload.contractReference) || isMissingRequiredValue(payload.skuMapping)) {
      throw new ApprovalError('CentralVendor create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.centralVendor.update({
        where: { id: ctx.entityId },
        data: {


          vendorName: payload.vendorName!,



          vendorId: payload.vendorId!,



          contactPerson: payload.contactPerson!,



          // ***** Start Form Builder Testing_5_11 *****
          email: payload.email!.toLowerCase(),
          // **** End Form Builder Testing_5_11 ****



          phone: payload.phone!,



          gstNumber: payload.gstNumber!,



          bankAccount: payload.bankAccount!,



          address: payload.address!,



          complianceDocument: payload.complianceDocument!,



          contractReference: payload.contractReference!,



          skuMapping: payload.skuMapping!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.centralVendor.create({
      data: {


        vendorName: payload.vendorName!,



        vendorId: payload.vendorId!,



        contactPerson: payload.contactPerson!,



        // ***** Start Form Builder Testing_5_11 *****
        email: payload.email!.toLowerCase(),
        // **** End Form Builder Testing_5_11 ****



        phone: payload.phone!,



        gstNumber: payload.gstNumber!,



        bankAccount: payload.bankAccount!,



        address: payload.address!,



        complianceDocument: payload.complianceDocument!,



        contractReference: payload.contractReference!,



        skuMapping: payload.skuMapping!,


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
      throw new ApprovalError('CentralVendor update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.CentralVendorUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.vendorName !== undefined) {

      updateData.vendorName = payload.vendorName;

    }

    if (payload.vendorId !== undefined) {

      updateData.vendorId = payload.vendorId;

    }

    if (payload.contactPerson !== undefined) {

      updateData.contactPerson = payload.contactPerson;

    }

    if (payload.email !== undefined) {

      // ***** Start Form Builder Testing_5_11 *****
      updateData.email = payload.email!.toLowerCase();
      // **** End Form Builder Testing_5_11 ****

    }

    if (payload.phone !== undefined) {

      updateData.phone = payload.phone;

    }

    if (payload.gstNumber !== undefined) {

      updateData.gstNumber = payload.gstNumber;

    }

    if (payload.bankAccount !== undefined) {

      updateData.bankAccount = payload.bankAccount;

    }

    if (payload.address !== undefined) {

      updateData.address = payload.address;

    }

    if (payload.complianceDocument !== undefined) {

      updateData.complianceDocument = payload.complianceDocument;

    }

    if (payload.contractReference !== undefined) {

      updateData.contractReference = payload.contractReference;

    }

    if (payload.skuMapping !== undefined) {

      updateData.skuMapping = payload.skuMapping;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.centralVendor.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('CentralVendor delete approval requires entityId');
    }

    await tx.centralVendor.update({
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

export default new CentralVendorApprovalApplyHandler();
