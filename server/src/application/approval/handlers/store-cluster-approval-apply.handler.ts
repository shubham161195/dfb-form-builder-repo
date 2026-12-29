
import { Prisma } from '@prisma/client';
import { StoreClusterStatus } from '@application/databases/prisma/sqlite-enums';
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



type StoreClusterApprovalPayload = {

  clusterName?: string;

  clusterId?: string;

  storeName?: string;

  pricingGroup?: string;

  menuMapping?: string;

  clusterState?: string;

  status?: string;
};

function normalizeStatus(status?: string): StoreClusterStatus {
  return status?.toLowerCase() === 'inactive' ? StoreClusterStatus.INACTIVE : StoreClusterStatus.ACTIVE;
}

/**
 * Applies approved StoreCluster mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class StoreClusterApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.STORE_CLUSTER;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('StoreCluster approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): StoreClusterApprovalPayload {
    return {

      clusterName: (data.cluster_name as string | undefined) ?? (data.clusterName as string | undefined),

      clusterId: (data.cluster_id as string | undefined) ?? (data.clusterId as string | undefined),

      storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

      pricingGroup: (data.pricing_group as string | undefined) ?? (data.pricingGroup as string | undefined),

      menuMapping: (data.menu_mapping as string | undefined) ?? (data.menuMapping as string | undefined),

      clusterState: (data.cluster_state as string | undefined) ?? (data.clusterState as string | undefined),

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.clusterName) || isMissingRequiredValue(payload.clusterId) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.pricingGroup) || isMissingRequiredValue(payload.menuMapping) || isMissingRequiredValue(payload.clusterState)) {
      throw new ApprovalError('StoreCluster create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.storeCluster.update({
        where: { id: ctx.entityId },
        data: {


          clusterName: payload.clusterName!,



          clusterId: payload.clusterId!,



          storeName: payload.storeName!,



          pricingGroup: payload.pricingGroup!,



          menuMapping: payload.menuMapping!,



          clusterState: payload.clusterState!,


          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.storeCluster.create({
      data: {


        clusterName: payload.clusterName!,



        clusterId: payload.clusterId!,



        storeName: payload.storeName!,



        pricingGroup: payload.pricingGroup!,



        menuMapping: payload.menuMapping!,



        clusterState: payload.clusterState!,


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
      throw new ApprovalError('StoreCluster update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.StoreClusterUncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.clusterName !== undefined) {

      updateData.clusterName = payload.clusterName;

    }

    if (payload.clusterId !== undefined) {

      updateData.clusterId = payload.clusterId;

    }

    if (payload.storeName !== undefined) {

      updateData.storeName = payload.storeName;

    }

    if (payload.pricingGroup !== undefined) {

      updateData.pricingGroup = payload.pricingGroup;

    }

    if (payload.menuMapping !== undefined) {

      updateData.menuMapping = payload.menuMapping;

    }

    if (payload.clusterState !== undefined) {

      updateData.clusterState = payload.clusterState;

    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.storeCluster.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('StoreCluster delete approval requires entityId');
    }

    await tx.storeCluster.update({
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

export default new StoreClusterApprovalApplyHandler();
