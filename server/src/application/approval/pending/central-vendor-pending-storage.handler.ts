
import { CentralVendorStatus } from '@application/databases/prisma/sqlite-enums';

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



type CentralVendorApprovalPayload = {

  vendorName?: string;

  vendorId?: string;

  contactPerson?: string;

  email?: string;

  phone?: string;

  gstNumber?: string;

  bankAccount?: string;

  address?: string | null;

  complianceDocument?: string;

  contractReference?: string;

  skuMapping?: string;

};

function parseCentralVendorPayload(data: Record<string, unknown>): CentralVendorApprovalPayload {
  return {

    vendorName: (data.vendor_name as string | undefined) ?? (data.vendorName as string | undefined),

    vendorId: (data.vendor_id as string | undefined) ?? (data.vendorId as string | undefined),

    contactPerson: (data.contact_person as string | undefined) ?? (data.contactPerson as string | undefined),

    email: (data.email as string | undefined) ?? (data.email as string | undefined),

    phone: (data.phone as string | undefined) ?? (data.phone as string | undefined),

    gstNumber: (data.gst_number as string | undefined) ?? (data.gstNumber as string | undefined),

    bankAccount: (data.bank_account as string | undefined) ?? (data.bankAccount as string | undefined),

    address: (data.address as string | null | undefined) ?? (data.address as string | null | undefined) ?? undefined,

    complianceDocument: (data.compliance_document as string | undefined) ?? (data.complianceDocument as string | undefined),

    contractReference: (data.contract_reference as string | undefined) ?? (data.contractReference as string | undefined),

    skuMapping: (data.sku_mapping as string | undefined) ?? (data.skuMapping as string | undefined),

  };
}

class CentralVendorPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.CENTRAL_VENDOR;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseCentralVendorPayload(proposedData);

    if (isMissingRequiredValue(payload.vendorName) || isMissingRequiredValue(payload.vendorId) || isMissingRequiredValue(payload.contactPerson) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.gstNumber) || isMissingRequiredValue(payload.bankAccount) || isMissingRequiredValue(payload.address) || isMissingRequiredValue(payload.complianceDocument) || isMissingRequiredValue(payload.contractReference) || isMissingRequiredValue(payload.skuMapping)) {
      throw new ApprovalError('CentralVendor create payload is missing required fields');
    }

    const created = await prisma.centralVendor.create({
      data: {

        vendorName: payload.vendorName!,

        vendorId: payload.vendorId!,

        contactPerson: payload.contactPerson!,

        email: payload.email!,

        phone: payload.phone!,

        gstNumber: payload.gstNumber!,

        bankAccount: payload.bankAccount!,

        address: payload.address!,

        complianceDocument: payload.complianceDocument!,

        contractReference: payload.contractReference!,

        skuMapping: payload.skuMapping!,

        status: CentralVendorStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.centralVendor.update({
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
    await prisma.centralVendor.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.centralVendor.update({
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
      await client.centralVendor.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.centralVendor.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.centralVendor.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new CentralVendorPendingStorageHandler();
