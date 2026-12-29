
import { Prisma } from '@prisma/client';
import { StoreDeviceStatus } from '@application/databases/prisma/sqlite-enums';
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



type StoreDeviceApprovalPayload = {

  deviceType?: string;

  deviceId?: string;

  serialNumber?: string;

  modelName?: string;

  deviceStatus?: string;

  storeName?: string;

  installDate?: string;

  warrantyUntil?: string;

  ownership?: string;

  status?: string;
};

function normalizeStatus(status?: string): StoreDeviceStatus {
  return status?.toLowerCase() === 'inactive' ? StoreDeviceStatus.INACTIVE : StoreDeviceStatus.ACTIVE;
}

/**
 * Applies approved StoreDevice mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class StoreDeviceApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.STORE_DEVICE;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('StoreDevice approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): StoreDeviceApprovalPayload {
    return {

      deviceType: (data.device_type as string | undefined) ?? (data.deviceType as string | undefined),

      deviceId: (data.device_id as string | undefined) ?? (data.deviceId as string | undefined),

      serialNumber: (data.serial_number as string | undefined) ?? (data.serialNumber as string | undefined),

      modelName: (data.model_name as string | undefined) ?? (data.modelName as string | undefined),

      deviceStatus: (data.device_status as string | undefined) ?? (data.deviceStatus as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      installDate: (data.install_date as string | undefined) ?? (data.installDate as string | undefined),

      warrantyUntil: (data.warranty_until as string | undefined) ?? (data.warrantyUntil as string | undefined),

      ownership: data.ownership as string | undefined,

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.deviceType) || isMissingRequiredValue(payload.deviceId) || isMissingRequiredValue(payload.serialNumber) || isMissingRequiredValue(payload.modelName) || isMissingRequiredValue(payload.deviceStatus) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.installDate) || isMissingRequiredValue(payload.warrantyUntil) || isMissingRequiredValue(payload.ownership)) {
      throw new ApprovalError('StoreDevice create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.storeDevice.update({
        where: { id: ctx.entityId },
        data: {


          deviceType: payload.deviceType!,



          deviceId: payload.deviceId!,



          serialNumber: payload.serialNumber!,



          modelName: payload.modelName!,



          deviceStatus: payload.deviceStatus!,



          storeName: payload.storeName!,



          installDate: payload.installDate!,



          warrantyUntil: payload.warrantyUntil!,



          ownership: payload.ownership!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.storeDevice.create({
      data: {


        deviceType: payload.deviceType!,



        deviceId: payload.deviceId!,



        serialNumber: payload.serialNumber!,



        modelName: payload.modelName!,



        deviceStatus: payload.deviceStatus!,



        storeName: payload.storeName!,



        installDate: payload.installDate!,



        warrantyUntil: payload.warrantyUntil!,



        ownership: payload.ownership!,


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
      throw new ApprovalError('StoreDevice update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.StoreDeviceUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.deviceType !== undefined) {

      updateData.deviceType = payload.deviceType;

    }

    if (payload.deviceId !== undefined) {

      updateData.deviceId = payload.deviceId;

    }

    if (payload.serialNumber !== undefined) {

      updateData.serialNumber = payload.serialNumber;

    }

    if (payload.modelName !== undefined) {

      updateData.modelName = payload.modelName;

    }

    if (payload.deviceStatus !== undefined) {

      updateData.deviceStatus = payload.deviceStatus;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.installDate !== undefined) {

      updateData.installDate = payload.installDate;

    }

    if (payload.warrantyUntil !== undefined) {

      updateData.warrantyUntil = payload.warrantyUntil;

    }

    if (payload.ownership !== undefined) {

      updateData.ownership = payload.ownership;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.storeDevice.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('StoreDevice delete approval requires entityId');
    }

    await tx.storeDevice.update({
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

export default new StoreDeviceApprovalApplyHandler();
