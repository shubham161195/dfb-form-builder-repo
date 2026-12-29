
import { Prisma } from '@prisma/client';
import { StoreMasterStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';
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

  address?: string;

  pricingGroup?: string;

  loyaltyEligibility?: string;

  allowedDevices?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  centralSupplier?: string;

  localInventoryList?: string;

  deactivationDocument?: string;

  status?: string;
};

function normalizeStatus(status?: string): StoreMasterStatus {
  return status?.toLowerCase() === 'inactive' ? StoreMasterStatus.INACTIVE : StoreMasterStatus.ACTIVE;
}

/**
 * Applies approved StoreMaster mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class StoreMasterApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.STORE_MASTER;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('StoreMaster approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): StoreMasterApprovalPayload {
    return {

      storeType: (data.store_type as string | undefined) ?? (data.storeType as string | undefined),

      storeId: (data.store_id as string | undefined) ?? (data.storeId as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      storeOwnerName: (data.store_owner_name as string | undefined) ?? (data.storeOwnerName as string | undefined),

      blCode: (data.bl_code as string | undefined) ?? (data.blCode as string | undefined),

      email: data.email as string | undefined,

      phone: data.phone as string | undefined,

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

      pincode: data.pincode as string | undefined,

      state: locationStoreKey(data.state_id, data.state),

      district: locationStoreKey(data.district_id, data.district),

      city: locationStoreKey(data.city_id, data.city),

      formValues: resolveFormValues(data),

      address: data.address as string | undefined,

      pricingGroup: (data.pricing_group as string | undefined) ?? (data.pricingGroup as string | undefined),

      loyaltyEligibility: (data.loyalty_eligibility as string | undefined) ?? (data.loyaltyEligibility as string | undefined),

      allowedDevices: normalizeJsonInput(
        data.allowed_devices !== undefined ? data.allowed_devices : data.allowedDevices,
        'allowed_devices'
      ),

      centralSupplier: (data.central_supplier as string | undefined) ?? (data.centralSupplier as string | undefined),

      localInventoryList: (data.local_inventory_list as string | undefined) ?? (data.localInventoryList as string | undefined),

      deactivationDocument: (data.deactivation_document as string | undefined) ?? (data.deactivationDocument as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.storeType) || isMissingRequiredValue(payload.storeId) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.storeOwnerName) || isMissingRequiredValue(payload.blCode) || isMissingRequiredValue(payload.email) || isMissingRequiredValue(payload.phone) || isMissingRequiredValue(payload.timeZone) || isMissingRequiredValue(payload.storeFormat) || isMissingRequiredValue(payload.openingTime) || isMissingRequiredValue(payload.closingTime) || isMissingRequiredValue(payload.gstNumber) || isMissingRequiredValue(payload.fssaiNumber) || isMissingRequiredValue(payload.fssaiDocument) || isMissingRequiredValue(payload.complianceDocuments) || isMissingRequiredValue(payload.pincode) || isMissingRequiredValue(payload.state) || isMissingRequiredValue(payload.district) || isMissingRequiredValue(payload.city) || isMissingRequiredValue(payload.address) || isMissingRequiredValue(payload.pricingGroup) || isMissingRequiredValue(payload.loyaltyEligibility) || isMissingRequiredValue(payload.allowedDevices) || isMissingRequiredValue(payload.centralSupplier) || isMissingRequiredValue(payload.localInventoryList) || isMissingRequiredValue(payload.deactivationDocument)) {
      throw new ApprovalError('StoreMaster create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.storeMaster.update({
        where: { id: ctx.entityId },
        data: {


          storeType: payload.storeType!,



          storeId: payload.storeId!,



          storeName: payload.storeName!,



          storeOwnerName: payload.storeOwnerName!,



          blCode: payload.blCode!.toUpperCase(),



          // ***** Start Form Builder Testing_5_11 *****
          email: payload.email!.toLowerCase(),
          // **** End Form Builder Testing_5_11 ****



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


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.storeMaster.create({
      data: {


        storeType: payload.storeType!,



        storeId: payload.storeId!,



        storeName: payload.storeName!,



        storeOwnerName: payload.storeOwnerName!,



        blCode: payload.blCode!.toUpperCase(),



        // ***** Start Form Builder Testing_5_11 *****
        email: payload.email!.toLowerCase(),
        // **** End Form Builder Testing_5_11 ****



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
      throw new ApprovalError('StoreMaster update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.StoreMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.storeType !== undefined) {

      updateData.storeType = payload.storeType;

    }

    if (payload.storeId !== undefined) {

      updateData.storeId = payload.storeId;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.storeOwnerName !== undefined) {

      updateData.storeOwnerName = payload.storeOwnerName;

    }

    if (payload.blCode !== undefined) {

      updateData.blCode = payload.blCode.toUpperCase();

    }

    if (payload.email !== undefined) {

      // ***** Start Form Builder Testing_5_11 *****
      updateData.email = payload.email!.toLowerCase();
      // **** End Form Builder Testing_5_11 ****

    }

    if (payload.phone !== undefined) {

      updateData.phone = payload.phone;

    }

    if (payload.timeZone !== undefined) {

      updateData.timeZone = payload.timeZone;

    }

    if (payload.storeFormat !== undefined) {

      updateData.storeFormat = payload.storeFormat;

    }

    if (payload.openingTime !== undefined) {

      updateData.openingTime = payload.openingTime;

    }

    if (payload.closingTime !== undefined) {

      updateData.closingTime = payload.closingTime;

    }

    if (payload.gstNumber !== undefined) {

      updateData.gstNumber = payload.gstNumber;

    }

    if (payload.fssaiNumber !== undefined) {

      updateData.fssaiNumber = payload.fssaiNumber;

    }

    if (payload.fssaiDocument !== undefined) {

      updateData.fssaiDocument = payload.fssaiDocument;

    }

    if (payload.complianceDocuments !== undefined) {

      updateData.complianceDocuments = payload.complianceDocuments;

    }

    if (payload.pincode !== undefined) {

      updateData.pincode = payload.pincode.toUpperCase();

    }

    if (payload.state !== undefined) {

      updateData.state = payload.state;

    }

    if (payload.district !== undefined) {

      updateData.district = payload.district;

    }

    if (payload.formValues !== undefined) {

      updateData.formValues = payload.formValues;

    }

    if (payload.city !== undefined) {

      updateData.city = payload.city;

    }

    if (payload.address !== undefined) {

      updateData.address = payload.address;

    }

    if (payload.pricingGroup !== undefined) {

      updateData.pricingGroup = payload.pricingGroup;

    }

    if (payload.loyaltyEligibility !== undefined) {

      updateData.loyaltyEligibility = payload.loyaltyEligibility;

    }

    if (payload.allowedDevices !== undefined) {

      updateData.allowedDevices = payload.allowedDevices;

    }

    if (payload.centralSupplier !== undefined) {

      updateData.centralSupplier = payload.centralSupplier;

    }

    if (payload.localInventoryList !== undefined) {

      updateData.localInventoryList = payload.localInventoryList;

    }

    if (payload.deactivationDocument !== undefined) {

      updateData.deactivationDocument = payload.deactivationDocument;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.storeMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('StoreMaster delete approval requires entityId');
    }

    await tx.storeMaster.update({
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

export default new StoreMasterApprovalApplyHandler();
