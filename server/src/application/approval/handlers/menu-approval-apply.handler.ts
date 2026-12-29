import { Prisma } from '@prisma/client';

import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';

type MenuApprovalPayload = {
  name?: string;
  route?: string;
  parentId?: number | null;
  icon?: string | null;
  sortOrder?: number;
  isActive?: boolean;
};

class MenuApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.MENU;

  private parsePayload(data: Record<string, unknown>): MenuApprovalPayload {
    return {
      name: data.name as string | undefined,
      route: data.route as string | undefined,
      parentId:
        (data.parent_id as number | null | undefined) ??
        (data.parentId as number | null | undefined),
      icon: (data.icon as string | null | undefined) ?? undefined,
      sortOrder:
        (data.sort_order as number | undefined) ?? (data.sortOrder as number | undefined),
      isActive:
        (data.is_active as boolean | undefined) ?? (data.isActive as boolean | undefined),
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const payload = this.parsePayload(ctx.proposedData);
    if (!payload.name || !payload.route) {
      throw new ApprovalError('Menu create payload requires name and route');
    }

    if (ctx.entityId) {
      await tx.menu.update({
        where: { id: ctx.entityId },
        data: {
          name: payload.name,
          route: payload.route,
          parentId: payload.parentId ?? null,
          icon: payload.icon ?? null,
          sortOrder: payload.sortOrder ?? 0,
          isActive: payload.isActive ?? true,
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const menu = await tx.menu.create({
      data: {
        name: payload.name,
        route: payload.route,
        parentId: payload.parentId ?? null,
        icon: payload.icon ?? null,
        sortOrder: payload.sortOrder ?? 0,
        isActive: payload.isActive ?? true,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
      },
    });

    return menu.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Menu update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.MenuUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
    };

    if (payload.name !== undefined) updateData.name = payload.name;
    if (payload.route !== undefined) updateData.route = payload.route;
    if (payload.parentId !== undefined) updateData.parentId = payload.parentId;
    if (payload.icon !== undefined) updateData.icon = payload.icon;
    if (payload.sortOrder !== undefined) updateData.sortOrder = payload.sortOrder;
    if (payload.isActive !== undefined) updateData.isActive = payload.isActive;

    await tx.menu.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Menu delete approval requires entityId');
    }

    await tx.menu.update({
      where: { id: entityId },
      data: {
        ...softDeleteData(),
        ...clearPendingApprovalData(),
      },
    });

    return entityId;
  }
}

export default new MenuApprovalApplyHandler();
