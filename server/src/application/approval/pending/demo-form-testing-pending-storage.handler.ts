
import { Prisma } from '@prisma/client';
import { DemoFormTestingStatus } from '@application/databases/prisma/sqlite-enums';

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


type DemoFormTestingApprovalPayload = {

  name?: string;

  multiSelect?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  multiImages?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  menuItems?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  stateId?: number | null;

  districtId?: number | null;

  countryId?: string | null;

  externalStateId?: string | null;

  cityId?: string | null;

};

function parseDemoFormTestingPayload(data: Record<string, unknown>): DemoFormTestingApprovalPayload {
  return {

    name: (data.name as string | undefined) ?? (data.name as string | undefined),

    multiSelect: normalizeJsonInput(
      data.multi_select !== undefined ? data.multi_select : data.multiSelect,
      'multi_select'
    ),

    multiImages: normalizeJsonInput(
      data.multi_images !== undefined ? data.multi_images : data.multiImages,
      'multi_images'
    ),

    menuItems: normalizeJsonInput(
      data.menu_items !== undefined ? data.menu_items : data.menuItems,
      'menu_items'
    ),

    stateId:
      (data.state_id as number | null | undefined) ??
      (data.stateId as number | null | undefined),

    districtId:
      (data.district_id as number | null | undefined) ??
      (data.districtId as number | null | undefined),

    countryId: data.country_id != null ? String(data.country_id) : data.countryId != null ? String(data.countryId) : null,

    externalStateId: data.external_state_id != null ? String(data.external_state_id) : data.externalStateId != null ? String(data.externalStateId) : null,

    cityId: data.city_id != null ? String(data.city_id) : data.cityId != null ? String(data.cityId) : null,

  };
}

class DemoFormTestingPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.DEMO_FORM_TESTING;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseDemoFormTestingPayload(proposedData);

    if (isMissingRequiredValue(payload.name) || isMissingRequiredValue(payload.multiSelect) || isMissingRequiredValue(payload.multiImages) || isMissingRequiredValue(payload.menuItems)) {
      throw new ApprovalError('DemoFormTesting create payload is missing required fields');
    }

    const created = await prisma.demoFormTesting.create({
      data: {

        name: payload.name!,

        multiSelect: payload.multiSelect!,

        multiImages: payload.multiImages!,

        menuItems: payload.menuItems!,

        stateId: payload.stateId ?? null,

        districtId: payload.districtId ?? null,

        countryId: payload.countryId ?? null,

        externalStateId: payload.externalStateId ?? null,

        cityId: payload.cityId ?? null,

        status: DemoFormTestingStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.demoFormTesting.update({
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
    await prisma.demoFormTesting.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.demoFormTesting.update({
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
      await client.demoFormTesting.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.demoFormTesting.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.demoFormTesting.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new DemoFormTestingPendingStorageHandler();
