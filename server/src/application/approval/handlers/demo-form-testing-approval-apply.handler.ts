
import { Prisma } from '@prisma/client';
import { DemoFormTestingStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

function foreignId(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '' || value === 0 || value === '0') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function storedId(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  return String(value);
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

  status?: string;
};

function normalizeStatus(status?: string): DemoFormTestingStatus {
  return status?.toLowerCase() === 'inactive' ? DemoFormTestingStatus.INACTIVE : DemoFormTestingStatus.ACTIVE;
}

/**
 * Applies approved DemoFormTesting mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class DemoFormTestingApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.DEMO_FORM_TESTING;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('DemoFormTesting approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): DemoFormTestingApprovalPayload {
    return {

      name: data.name as string | undefined,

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

      stateId: foreignId(data.state_id ?? data.stateId),

      districtId: foreignId(data.district_id ?? data.districtId),

      countryId: storedId(data.country_id ?? data.countryId),

      externalStateId: storedId(data.external_state_id ?? data.externalStateId),

      cityId: storedId(data.city_id ?? data.cityId),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.name) || isMissingRequiredValue(payload.multiSelect) || isMissingRequiredValue(payload.multiImages) || isMissingRequiredValue(payload.menuItems)) {
      throw new ApprovalError('DemoFormTesting create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.demoFormTesting.update({
        where: { id: ctx.entityId },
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

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.demoFormTesting.create({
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
      throw new ApprovalError('DemoFormTesting update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.DemoFormTestingUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.name !== undefined) {

      updateData.name = payload.name;

    }

    if (payload.multiSelect !== undefined) {

      updateData.multiSelect = payload.multiSelect;

    }

    if (payload.multiImages !== undefined) {

      updateData.multiImages = payload.multiImages;

    }

    if (payload.menuItems !== undefined) {

      updateData.menuItems = payload.menuItems;

    }

    if (payload.stateId !== undefined) {

      updateData.stateId = payload.stateId;

    }

    if (payload.districtId !== undefined) {

      updateData.districtId = payload.districtId;

    }

    if (payload.countryId !== undefined) {

      updateData.countryId = payload.countryId;

    }

    if (payload.externalStateId !== undefined) {

      updateData.externalStateId = payload.externalStateId;

    }

    if (payload.cityId !== undefined) {

      updateData.cityId = payload.cityId;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.demoFormTesting.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('DemoFormTesting delete approval requires entityId');
    }

    await tx.demoFormTesting.update({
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

export default new DemoFormTestingApprovalApplyHandler();
