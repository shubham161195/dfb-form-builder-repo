
import type { StoreCluster, Prisma } from '@prisma/client';
import type { StoreClusterStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: StoreClusterStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * StoreCluster Response DTO
 */
export class StoreClusterResponseDTO {
  id: number;

  cluster_name: string;

  cluster_id: string;

  store_name: string;

  pricing_group: string;

  menu_mapping: string;

  cluster_state: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: StoreCluster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.cluster_name = record.clusterName;

    this.cluster_id = record.clusterId;

    this.store_name = record.storeName;

    this.pricing_group = record.pricingGroup;

    this.menu_mapping = record.menuMapping;

    this.cluster_state = record.clusterState;


    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(
    record: StoreCluster,
    pendingApproval?: PendingApprovalRowSource | null
  ): StoreClusterResponseDTO {
    return new StoreClusterResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: StoreCluster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): StoreClusterResponseDTO[] {
    return records.map((record) =>
      StoreClusterResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): StoreClusterResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      clusterName: String(proposed.cluster_name ?? proposed.clusterName ?? ''),

      clusterId: String(proposed.cluster_id ?? proposed.clusterId ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      pricingGroup: String(proposed.pricing_group ?? proposed.pricingGroup ?? ''),

      menuMapping: String(proposed.menu_mapping ?? proposed.menuMapping ?? ''),

      clusterState: String(proposed.cluster_state ?? proposed.clusterState ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as StoreCluster;

    return StoreClusterResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: StoreCluster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): StoreClusterResponseDTO[] {
    return [
      ...StoreClusterResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(StoreClusterResponseDTO.fromPendingCreate),
    ];
  }
}

export class StoreClusterSummaryDTO {
  id: number;

  cluster_name: string;

  store_name: string;


  constructor(record: StoreCluster) {
    this.id = record.id;

    this.cluster_name = record.clusterName;

    this.store_name = record.storeName;

  }

  static fromModel(record: StoreCluster): StoreClusterSummaryDTO {
    return new StoreClusterSummaryDTO(record);
  }

  static fromModels(records: StoreCluster[]): StoreClusterSummaryDTO[] {
    return records.map((record) => StoreClusterSummaryDTO.fromModel(record));
  }
}

