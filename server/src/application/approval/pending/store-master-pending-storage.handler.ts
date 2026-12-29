
import { Prisma } from '@prisma/client';
import { StoreMasterStatus } from '@application/databases/prisma/sqlite-enums';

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
import { resolveFormValues } from '@application/helpers/form-values.helper';

function locationStoreKey(idValue: unknown, nameValue: unknown): string | undefined {
  const raw = idValue !== undefined && idValue !== null ? idValue : nameValue;
  if (raw === undefined || raw === null) return undefined;
  const text = String(raw).trim();
  return text || undefined;
}

function isMissingRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}


function isJsonInputValue(value: unknown): value is Prisma.InputJsonValue {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return true;
  if (Array.isArray(value)) return value.every((item) => item === null || isJsonInputValue(item));
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).every((item) => item === null || isJsonInputValue(item));
  }
  return false;
}

function normalizeJsonInput(
  value: unknown,
  fieldName: string
): Prisma.InputJsonValue | typeof Prisma.DbNull | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.DbNull;
  if (!isJsonInputValue(value)) {
    throw new ApprovalError(`${fieldName} must contain valid JSON`);
  }
  return value;
}


type StoreMasterApprovalPayload = {

  storeType?: string;

  storeId?: string;

  storeName?: string;

  storeOwnerName?: string;

  blCode?: string;

  email?: string;

  phone?: string;

  timeZone?: string;

  storeFormat?: string;

  openingTime?: string;

  closingTime?: string;

  gstNumber?: string;

  fssaiNumber?: string;

  fssaiDocument?: string;

  complianceDocuments?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  pincode?: string;

  state?: string;

  district?: string;

  city?: string;

  formValues?: Prisma.InputJsonObject;

  address?: string | null;

  pricingGroup?: string;

  loyaltyEligibility?: string;

  allowedDevices?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  centralSupplier?: string;

  localInventoryList?: string;

  deactivationDocument?: string;

};

function parseStoreMasterPayload(data: Record<string, unknown>): StoreMasterApprovalPayload {
  return {

    storeType: (data.store_type as string | undefined) ?? (data.storeType as string | undefined),

    storeId: (data.store_id as string | undefined) ?? (data.storeId as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    storeOwnerName: (data.store_owner_name as string | undefined) ?? (data.storeOwnerName as string | undefined),

    blCode: (data.bl_code as string | undefined) ?? (data.blCode as string | undefined),

    email: (data.email as string | undefined) ?? (data.email as string | undefined),

    phone: (data.phone as string | undefined) ?? (data.phone as string | undefined),

    timeZone: (data.time_zone as string | undefined) ?? (data.timeZone as string | undefined),

    storeFormat: (data.store_format as string | undefined) ?? (data.storeFormat as string | undefined),

    openingTime: (data.opening_time as string | undefined) ?? (data.openingTime as string | undefined),

    closingTime: (data.closing_time as string | undefined) ?? (data.closingTime as string | undefined),

    gstNumber: (data.gst_number as string | undefined) ?? (data.gstNumber as string | undefined),

    fssaiNumber: (data.fssai_number as string | undefined) ?? (data.fssaiNumber as string | undefined),

    fssaiDocument: (data.fssai_document as string | undefined) ?? (data.fssaiDocument as string | undefined),

    complianceDocuments: normalizeJsonInput(
      data.compliance_documents !== undefined ? data.compliance_documents : data.complianceDocuments,
      'compliance_documents'
    ),

    pincode: (data.pincode as string | undefined) ?? (data.pincode as string | undefined),

    state: locationStoreKey(data.state_id, data.state),

    district: locationStoreKey(data.district_id, data.district),

    city: locationStoreKey(data.city_id, data.city),

    formValues: resolveFormValues(data),

    address: (data.address as string | null | undefined) ?? (data.address as string | null | undefined) ?? undefined,

    pricingGroup: (data.pricing_group as string | undefined) ?? (data.pricingGroup as string | undefined),

    loyaltyEligibility: (data.loyalty_eligibility as string | undefined) ?? (data.loyaltyEligibility as string | undefined),

    allowedDevices: normalizeJsonInput(
      data.allowed_devices !== undefined ? data.allowed_devices : data.allowedDevices,
      'allowed_devices'
    ),

    centralSupplier: (data.central_supplier as string | undefined) ?? (data.centralSupplier as string | undefined),

    localInventoryList: (data.local_inventory_list as string | undefined) ?? (data.localInventoryList as string | undefined),

    deactivationDocument: (data.deactivation_document as string | undefined) ?? (data.deactivationDocument as string | undefined),

  };
}

class StoreMasterPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.STORE_MASTER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseStoreMasterPayload(proposedData);

    if (isMissingRequiredValue(payload.storeType) || isMissingRequiredValue(payload.storeId) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.storeOwnerName) || isMissingRequiredValue(payload.blCode) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.timeZone) || isMissingRequiredValue(payload.storeFormat) || isMissingRequiredValue(payload.openingTime) || isMissingRequiredValue(payload.closingTime) || isMissingRequiredValue(payload.gstNumber) || isMissingRequiredValue(payload.fssaiNumber) || isMissingRequiredValue(payload.fssaiDocument) || isMissingRequiredValue(payload.complianceDocuments) || isMissingRequiredValue(payload.pincode) || isMissingRequiredValue(payload.state) || isMissingRequiredValue(payload.district) || isMissingRequiredValue(payload.city) || isMissingRequiredValue(payload.address) || isMissingRequiredValue(payload.pricingGroup) || isMissingRequiredValue(payload.loyaltyEligibility) || isMissingRequiredValue(payload.allowedDevices) || isMissingRequiredValue(payload.centralSupplier) || isMissingRequiredValue(payload.localInventoryList) || isMissingRequiredValue(payload.deactivationDocument)) {
      throw new ApprovalError('StoreMaster create payload is missing required fields');
    }

    const created = await prisma.storeMaster.create({
      data: {

        storeType: payload.storeType!,

        storeId: payload.storeId!,

        storeName: payload.storeName!,

        storeOwnerName: payload.storeOwnerName!,

        blCode: payload.blCode!.toUpperCase(),

        email: payload.email!,

        phone: payload.phone!,

        timeZone: payload.timeZone!,

        storeFormat: payload.storeFormat!,

        openingTime: payload.openingTime!,

        closingTime: payload.closingTime!,

        gstNumber: payload.gstNumber!,

        fssaiNumber: payload.fssaiNumber!,

        fssaiDocument: payload.fssaiDocument!,

        complianceDocuments: payload.complianceDocuments!,

        pincode: payload.pincode!.toUpperCase(),

        state: payload.state!,

        district: payload.district!,

        city: payload.city!,

        formValues: payload.formValues,

        address: payload.address!,

        pricingGroup: payload.pricingGroup!,

        loyaltyEligibility: payload.loyaltyEligibility!,

        allowedDevices: payload.allowedDevices!,

        centralSupplier: payload.centralSupplier!,

        localInventoryList: payload.localInventoryList!,

        deactivationDocument: payload.deactivationDocument!,

        status: StoreMasterStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.storeMaster.update({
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
    await prisma.storeMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.storeMaster.update({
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
      await client.storeMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.storeMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.storeMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new StoreMasterPendingStorageHandler();
