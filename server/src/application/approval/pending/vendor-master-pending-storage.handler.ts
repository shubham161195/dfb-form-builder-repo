
import { VendorMasterStatus } from '@application/databases/prisma/sqlite-enums';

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

type VendorMasterApprovalPayload = {

  name?: string;

  description?: string | null;

  phone1?: string;

  phone2?: string;

  email?: string;

  addess?: string;

  note?: string;

};

function parseVendorMasterPayload(data: Record<string, unknown>): VendorMasterApprovalPayload {
  return {

    name: (data.name as string | undefined) ?? (data.name as string | undefined),

    description: (data.description as string | null | undefined) ?? (data.description as string | null | undefined) ?? undefined,

    phone1: data.phone1 != null ? String(data.phone1) : undefined,

    phone2: data.phone2 != null ? String(data.phone2) : undefined,

    email: (data.email as string | undefined) ?? (data.email as string | undefined),

    addess: (data.addess as string | undefined) ?? (data.addess as string | undefined),

    note: (data.Note as string | undefined) ?? (data.note as string | undefined),

  };
}

class VendorMasterPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.VENDOR_MASTER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseVendorMasterPayload(proposedData);

    if (!payload.name || !payload.phone1 || !payload.phone2 || !payload.email || !payload.addess || !payload.note) {
      throw new ApprovalError('VendorMaster create payload is missing required fields');
    }

    const created = await prisma.vendorMaster.create({
      data: {

        name: payload.name!,

        description: payload.description!,

        phone1: payload.phone1!,

        phone2: payload.phone2!,

        email: payload.email!,

        addess: payload.addess!,

        note: payload.note!,

        status: VendorMasterStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.vendorMaster.update({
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
    await prisma.vendorMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.vendorMaster.update({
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
      await client.vendorMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.vendorMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.vendorMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new VendorMasterPendingStorageHandler();
