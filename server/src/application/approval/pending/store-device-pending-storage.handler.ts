
import { StoreDeviceStatus } from '@application/databases/prisma/sqlite-enums';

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

};

function parseStoreDevicePayload(data: Record<string, unknown>): StoreDeviceApprovalPayload {
  return {

    deviceType: (data.device_type as string | undefined) ?? (data.deviceType as string | undefined),

    deviceId: (data.device_id as string | undefined) ?? (data.deviceId as string | undefined),

    serialNumber: (data.serial_number as string | undefined) ?? (data.serialNumber as string | undefined),

    modelName: (data.model_name as string | undefined) ?? (data.modelName as string | undefined),

    deviceStatus: (data.device_status as string | undefined) ?? (data.deviceStatus as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    installDate: (data.install_date as string | undefined) ?? (data.installDate as string | undefined),

    warrantyUntil: (data.warranty_until as string | undefined) ?? (data.warrantyUntil as string | undefined),

    ownership: (data.ownership as string | undefined) ?? (data.ownership as string | undefined),

  };
}

class StoreDevicePendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.STORE_DEVICE;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseStoreDevicePayload(proposedData);

    if (isMissingRequiredValue(payload.deviceType) || isMissingRequiredValue(payload.deviceId) || isMissingRequiredValue(payload.serialNumber) || isMissingRequiredValue(payload.modelName) || isMissingRequiredValue(payload.deviceStatus) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.installDate) || isMissingRequiredValue(payload.warrantyUntil) || isMissingRequiredValue(payload.ownership)) {
      throw new ApprovalError('StoreDevice create payload is missing required fields');
    }

    const created = await prisma.storeDevice.create({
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

        status: StoreDeviceStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.storeDevice.update({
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
    await prisma.storeDevice.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.storeDevice.update({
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
      await client.storeDevice.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.storeDevice.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.storeDevice.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new StoreDevicePendingStorageHandler();
