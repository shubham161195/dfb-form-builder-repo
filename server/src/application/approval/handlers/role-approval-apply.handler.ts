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

type RoleApprovalPayload = {
  name?: string;
  description?: string | null;
  status?: boolean;
};

class RoleApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.ROLE;

  private parsePayload(data: Record<string, unknown>): RoleApprovalPayload {
    const status =
      data.is_active !== undefined
        ? Boolean(data.is_active)
        : data.status !== undefined
          ? Boolean(data.status)
          : undefined;

    return {
      name: data.name as string | undefined,
      description: (data.description as string | null | undefined) ?? undefined,
      status,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const payload = this.parsePayload(ctx.proposedData);
    if (!payload.name) {
      throw new ApprovalError('Role create payload requires name');
    }

    if (ctx.entityId) {
      await tx.role.update({
        where: { id: ctx.entityId },
        data: {
          name: payload.name,
          description: payload.description ?? null,
          status: payload.status ?? true,
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const role = await tx.role.create({
      data: {
        name: payload.name,
        description: payload.description ?? null,
        status: payload.status ?? true,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return role.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Role update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.RoleUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };

    if (payload.name !== undefined) updateData.name = payload.name;
    if (payload.description !== undefined) updateData.description = payload.description;
    if (payload.status !== undefined) updateData.status = payload.status;

    await tx.role.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('Role delete approval requires entityId');
    }

    await tx.role.update({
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

export default new RoleApprovalApplyHandler();
