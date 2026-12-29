import { BranchStatus } from '@application/databases/prisma/sqlite-enums';

import { ApprovalAction, ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import prisma from '../../databases/prisma/prisma.client';
import type { EntityPendingStorageHandler } from './entity-pending-storage.types';

type BranchApprovalPayload = {
  branchName?: string;
  branchCode?: string;
  address?: string | null;
  contactNo?: string | null;
  stateId?: number | null;
  districtId?: number | null;
  cityId?: number | null;
  pin?: string | null;
  lat?: number | null;
  long?: number | null;
  roTypeId?: number | null;
  roOwnershipTypeId?: number | null;
  menuCardId?: number | null;
  accountName?: string | null;
  accountNumber?: string | null;
  ifsc?: string | null;
  upiId?: string | null;
  parentId?: number | null;
  createdBy?: number;
};

function parseBranchPayload(data: Record<string, unknown>): BranchApprovalPayload {
  return {
    branchName: (data.branch_name as string | undefined) ?? (data.branchName as string | undefined),
    branchCode: (data.branch_code as string | undefined) ?? (data.branchCode as string | undefined),
    address: (data.address as string | null | undefined) ?? undefined,
    contactNo:
      (data.contact_no as string | null | undefined) ??
      (data.contactNo as string | null | undefined),
    stateId:
      (data.state_id as number | null | undefined) ?? (data.stateId as number | null | undefined),
    districtId:
      (data.district_id as number | null | undefined) ??
      (data.districtId as number | null | undefined),
    cityId:
      (data.city_id as number | null | undefined) ?? (data.cityId as number | null | undefined),
    pin: (data.pin as string | null | undefined) ?? undefined,
    lat: (data.lat as number | null | undefined) ?? undefined,
    long: (data.long as number | null | undefined) ?? undefined,
    roTypeId:
      (data.ro_type_id as number | null | undefined) ??
      (data.roTypeId as number | null | undefined),
    roOwnershipTypeId:
      (data.ro_ownership_type_id as number | null | undefined) ??
      (data.roOwnershipTypeId as number | null | undefined),
    menuCardId:
      (data.menu_card_id as number | null | undefined) ??
      (data.menuCardId as number | null | undefined),
    accountName:
      (data.account_name as string | null | undefined) ??
      (data.accountName as string | null | undefined),
    accountNumber:
      (data.account_number as string | null | undefined) ??
      (data.accountNumber as string | null | undefined),
    ifsc: (data.ifsc as string | null | undefined) ?? undefined,
    upiId: (data.upi_id as string | null | undefined) ?? (data.upiId as string | null | undefined),
    parentId:
      (data.parent_id as number | null | undefined) ?? (data.parentId as number | null | undefined),
    createdBy: (data.created_by as number | undefined) ?? (data.createdBy as number | undefined),
  };
}

class BranchPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.BRANCH;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseBranchPayload(proposedData);
    if (!payload.branchName || !payload.branchCode) {
      throw new ApprovalError('Branch create payload requires branchName and branchCode');
    }

    const created = await prisma.branchMaster.create({
      data: {
        branchName: payload.branchName,
        branchCode: payload.branchCode.toUpperCase(),
        address: payload.address ?? null,
        contactNo: payload.contactNo ?? null,
        stateId: payload.stateId ?? null,
        districtId: payload.districtId ?? null,
        cityId: payload.cityId ?? null,
        pin: payload.pin ?? null,
        lat: payload.lat ?? null,
        long: payload.long ?? null,
        roTypeId: payload.roTypeId ?? null,
        roOwnershipTypeId: payload.roOwnershipTypeId ?? null,
        menuCardId: payload.menuCardId ?? null,
        accountName: payload.accountName ?? null,
        accountNumber: payload.accountNumber ?? null,
        ifsc: payload.ifsc ?? null,
        upiId: payload.upiId ?? null,
        parentId: payload.parentId ?? null,
        status: BranchStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
        ...(payload.createdBy !== undefined ? { createdBy: payload.createdBy } : {}),
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.branchMaster.update({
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
    await prisma.branchMaster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.branchMaster.update({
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
      await client.branchMaster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.branchMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.branchMaster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new BranchPendingStorageHandler();
