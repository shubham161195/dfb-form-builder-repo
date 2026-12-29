
import { StoreClusterStatus } from '@application/databases/prisma/sqlite-enums';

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



type StoreClusterApprovalPayload = {

  clusterName?: string;

  clusterId?: string;

  storeName?: string;

  pricingGroup?: string;

  menuMapping?: string;

  clusterState?: string;

};

function parseStoreClusterPayload(data: Record<string, unknown>): StoreClusterApprovalPayload {
  return {

    clusterName: (data.cluster_name as string | undefined) ?? (data.clusterName as string | undefined),

    clusterId: (data.cluster_id as string | undefined) ?? (data.clusterId as string | undefined),

    storeName: (data.store_name as string | undefined) ?? (data.storeName as string | undefined),

    pricingGroup: (data.pricing_group as string | undefined) ?? (data.pricingGroup as string | undefined),

    menuMapping: (data.menu_mapping as string | undefined) ?? (data.menuMapping as string | undefined),

    clusterState: (data.cluster_state as string | undefined) ?? (data.clusterState as string | undefined),

  };
}

class StoreClusterPendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.STORE_CLUSTER;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseStoreClusterPayload(proposedData);

    if (isMissingRequiredValue(payload.clusterName) || isMissingRequiredValue(payload.clusterId) || isMissingRequiredValue(payload.storeName) || isMissingRequiredValue(payload.pricingGroup) || isMissingRequiredValue(payload.menuMapping) || isMissingRequiredValue(payload.clusterState)) {
      throw new ApprovalError('StoreCluster create payload is missing required fields');
    }

    const created = await prisma.storeCluster.create({
      data: {

        clusterName: payload.clusterName!,

        clusterId: payload.clusterId!,

        storeName: payload.storeName!,

        pricingGroup: payload.pricingGroup!,

        menuMapping: payload.menuMapping!,

        clusterState: payload.clusterState!,

        status: StoreClusterStatus.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.storeCluster.update({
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
    await prisma.storeCluster.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.storeCluster.update({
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
      await client.storeCluster.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.storeCluster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.storeCluster.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new StoreClusterPendingStorageHandler();
