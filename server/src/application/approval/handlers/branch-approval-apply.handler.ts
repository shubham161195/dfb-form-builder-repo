import { Prisma } from '@prisma/client';
import { BranchStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';
import {
  createBranchLocationTransactionLookup,
  validateBranchLocationChain,
} from '@application/helpers/branch-location.helper';
import { validateBranchRelationIds } from '@application/helpers/branch-relation.helper';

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
  status?: string;
  createdBy?: number | null;
};

function normalizeStatus(status?: string): BranchStatus {
  return status?.toLowerCase() === 'inactive' ? BranchStatus.INACTIVE : BranchStatus.ACTIVE;
}

class BranchApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.BRANCH;

  private payloadValue<T>(
    data: Record<string, unknown>,
    snakeCaseKey: string,
    camelCaseKey: string
  ): T | undefined {
    return (data[snakeCaseKey] !== undefined ? data[snakeCaseKey] : data[camelCaseKey]) as
      | T
      | undefined;
  }

  private parsePayload(data: Record<string, unknown>): BranchApprovalPayload {
    return {
      branchName:
        (data.branch_name as string | undefined) ?? (data.branchName as string | undefined),
      branchCode:
        (data.branch_code as string | undefined) ?? (data.branchCode as string | undefined),
      address: (data.address as string | null | undefined) ?? undefined,
      contactNo:
        (data.contact_no as string | null | undefined) ??
        (data.contactNo as string | null | undefined),
      stateId: this.payloadValue<number | null>(data, 'state_id', 'stateId'),
      districtId: this.payloadValue<number | null>(data, 'district_id', 'districtId'),
      cityId: this.payloadValue<number | null>(data, 'city_id', 'cityId'),
      pin: this.payloadValue<string | null>(data, 'pin', 'pin'),
      lat: this.payloadValue<number | null>(data, 'lat', 'lat'),
      long: this.payloadValue<number | null>(data, 'long', 'long'),
      roTypeId: this.payloadValue<number | null>(data, 'ro_type_id', 'roTypeId'),
      roOwnershipTypeId: this.payloadValue<number | null>(
        data,
        'ro_ownership_type_id',
        'roOwnershipTypeId'
      ),
      menuCardId: this.payloadValue<number | null>(data, 'menu_card_id', 'menuCardId'),
      accountName: this.payloadValue<string | null>(data, 'account_name', 'accountName'),
      accountNumber: this.payloadValue<string | null>(data, 'account_number', 'accountNumber'),
      ifsc: this.payloadValue<string | null>(data, 'ifsc', 'ifsc'),
      upiId: this.payloadValue<string | null>(data, 'upi_id', 'upiId'),
      parentId:
        (data.parent_id as number | null | undefined) ??
        (data.parentId as number | null | undefined),
      status: data.status as string | undefined,
      createdBy: this.payloadValue<number | null>(data, 'created_by', 'createdBy'),
    };
  }

  private async validateLocation(
    stateId: number | null | undefined,
    districtId: number | null | undefined,
    cityId: number | null | undefined,
    tx: ApprovalTransactionClient
  ): Promise<void> {
    if (
      !Number.isInteger(stateId) ||
      !Number.isInteger(districtId) ||
      !Number.isInteger(cityId) ||
      (stateId as number) <= 0 ||
      (districtId as number) <= 0 ||
      (cityId as number) <= 0
    ) {
      throw new ApprovalError(
        'Branch location requires valid stateId, districtId, and cityId values'
      );
    }

    try {
      await validateBranchLocationChain(
        stateId as number,
        districtId as number,
        cityId as number,
        createBranchLocationTransactionLookup(tx)
      );
    } catch (error) {
      if (error instanceof ApprovalError) {
        throw error;
      }
      throw new ApprovalError(
        error instanceof Error ? error.message : 'Invalid branch location chain'
      );
    }
  }

  private async validateRelations(
    roTypeId: number | null | undefined,
    roOwnershipTypeId: number | null | undefined,
    menuCardId: number | null | undefined,
    tx: ApprovalTransactionClient
  ): Promise<void> {
    try {
      await validateBranchRelationIds(
        { roTypeId, roOwnershipTypeId, menuCardId },
        {
          findRoType: (id) => tx.roTypes.findFirst({ where: { id }, select: { id: true } }),
          findRoOwnershipType: (id) =>
            tx.roOwnershipType.findFirst({ where: { id }, select: { id: true } }),
          findMenuCard: (id) =>
            tx.menuCardMaster.findFirst({ where: { id }, select: { id: true } }),
        }
      );
    } catch (error) {
      if (error instanceof ApprovalError) {
        throw error;
      }
      throw new ApprovalError(
        error instanceof Error ? error.message : 'Invalid branch relation reference'
      );
    }
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const payload = this.parsePayload(ctx.proposedData);
    if (!payload.branchName || !payload.branchCode) {
      throw new ApprovalError('Branch create payload requires branchName and branchCode');
    }
    await this.validateLocation(payload.stateId, payload.districtId, payload.cityId, tx);
    await this.validateRelations(
      payload.roTypeId,
      payload.roOwnershipTypeId,
      payload.menuCardId,
      tx
    );

    if (ctx.entityId) {
      await tx.branchMaster.update({
        where: { id: ctx.entityId },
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
          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...(payload.createdBy != null ? { createdBy: payload.createdBy } : {}),
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const branch = await tx.branchMaster.create({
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
        status: normalizeStatus(payload.status),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: payload.createdBy ?? ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return branch.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Branch update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const hasAnyLocation =
      payload.stateId !== undefined ||
      payload.districtId !== undefined ||
      payload.cityId !== undefined;
    if (hasAnyLocation) {
      const existing = await tx.branchMaster.findUnique({
        where: { id: entityId },
        select: { stateId: true, districtId: true, cityId: true },
      });
      if (!existing) {
        throw new ApprovalError(`Branch with id ${entityId} not found`);
      }

      await this.validateLocation(
        payload.stateId !== undefined ? payload.stateId : existing.stateId,
        payload.districtId !== undefined ? payload.districtId : existing.districtId,
        payload.cityId !== undefined ? payload.cityId : existing.cityId,
        tx
      );
    }

    await this.validateRelations(
      payload.roTypeId,
      payload.roOwnershipTypeId,
      payload.menuCardId,
      tx
    );

    const updateData: Prisma.BranchMasterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };

    if (payload.branchName !== undefined) {
      updateData.branchName = payload.branchName;
    }
    if (payload.branchCode !== undefined) {
      updateData.branchCode = payload.branchCode.toUpperCase();
    }
    if (payload.address !== undefined) {
      updateData.address = payload.address;
    }
    if (payload.contactNo !== undefined) {
      updateData.contactNo = payload.contactNo;
    }
    if (payload.stateId !== undefined) {
      updateData.stateId = payload.stateId;
    }
    if (payload.districtId !== undefined) {
      updateData.districtId = payload.districtId;
    }
    if (payload.cityId !== undefined) {
      updateData.cityId = payload.cityId;
    }
    if (payload.pin !== undefined) {
      updateData.pin = payload.pin;
    }
    if (payload.lat !== undefined) {
      updateData.lat = payload.lat;
    }
    if (payload.long !== undefined) {
      updateData.long = payload.long;
    }
    if (payload.roTypeId !== undefined) {
      updateData.roTypeId = payload.roTypeId;
    }
    if (payload.roOwnershipTypeId !== undefined) {
      updateData.roOwnershipTypeId = payload.roOwnershipTypeId;
    }
    if (payload.menuCardId !== undefined) {
      updateData.menuCardId = payload.menuCardId;
    }
    if (payload.accountName !== undefined) {
      updateData.accountName = payload.accountName;
    }
    if (payload.accountNumber !== undefined) {
      updateData.accountNumber = payload.accountNumber;
    }
    if (payload.ifsc !== undefined) {
      updateData.ifsc = payload.ifsc;
    }
    if (payload.upiId !== undefined) {
      updateData.upiId = payload.upiId;
    }
    if (payload.parentId !== undefined) {
      updateData.parentId = payload.parentId;
    }
    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.branchMaster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Branch delete approval requires entityId');
    }

    await tx.branchMaster.update({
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

export default new BranchApprovalApplyHandler();
