
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { StoreCluster, Prisma } from '@prisma/client';
import { StoreClusterStatus } from '@application/databases/prisma/sqlite-enums';
import { ApprovalEntityType, MenuRoute } from '@application/constants';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import {
  approveEntityApprovalRequest,
  rejectEntityApprovalRequest,
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
  submitEntityDeleteApproval,
} from '@application/helpers/approval.helper';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toStoreClusterStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  STORE_CLUSTER_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { StoreClusterListFilter } from '@repositories/store-cluster.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import storeClusterRepository from '@repositories/store-cluster.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const STORE_CLUSTER_IMPORT_COLUMNS = [

  { key: 'cluster_name', sample: 'Sample' },

  { key: 'cluster_id', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'pricing_group', sample: 'Sample' },

  { key: 'menu_mapping', sample: 'Sample' },

  { key: 'cluster_state', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface StoreClusterQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type StoreClusterCreatePayload = {

  cluster_name: string;

  cluster_id: string;

  store_name: string;

  pricing_group: string;

  menu_mapping: string;

  cluster_state: string;

  status?: 'active' | 'inactive';
};

type StoreClusterUpdatePayload = Partial<StoreClusterCreatePayload>;

export interface StoreClusterListResult {
  data: StoreCluster[];
  pagination: PaginatedResult<StoreCluster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type StoreClusterMutationResult = ApprovalMutationResult<StoreCluster>;

export type StoreClusterExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface StoreClusterExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class StoreClusterService {
  private normalizeStatus(status?: string): StoreClusterStatus {
    return status?.toLowerCase() === 'inactive' ? StoreClusterStatus.INACTIVE : StoreClusterStatus.ACTIVE;
  }

  private buildCreatePayload(data: StoreClusterCreatePayload): Record<string, unknown> {
    return {

      clusterName: data.cluster_name,

      clusterId: data.cluster_id,

      storeName: data.store_name,

      pricingGroup: data.pricing_group,

      menuMapping: data.menu_mapping,

      clusterState: data.cluster_state,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: StoreClusterUpdatePayload): Record<string, unknown> {
    return {

      clusterName: data.cluster_name !== undefined
        ? data.cluster_name
        : undefined,

      clusterId: data.cluster_id !== undefined
        ? data.cluster_id
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      pricingGroup: data.pricing_group !== undefined
        ? data.pricing_group
        : undefined,

      menuMapping: data.menu_mapping !== undefined
        ? data.menu_mapping
        : undefined,

      clusterState: data.cluster_state !== undefined
        ? data.cluster_state
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private storeClusterToSnapshot(record: StoreCluster): Record<string, unknown> {
    return {

      clusterName: record.clusterName,

      clusterId: record.clusterId,

      storeName: record.storeName,

      pricingGroup: record.pricingGroup,

      menuMapping: record.menuMapping,

      clusterState: record.clusterState,

      status: record.status.toLowerCase(),
    };
  }

  private async loadStoreCluster(entityId: number): Promise<StoreCluster> {
    const record = await storeClusterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`StoreCluster ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: StoreClusterCreatePayload, actor: ApprovalActor): Promise<StoreClusterMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.STORE_CLUSTER,
          menuRoute: MenuRoute.STORE_CLUSTERS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadStoreCluster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreCluster created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`StoreCluster create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating storeCluster:');
      throw error;
    }
  }

  async findAll(options: StoreClusterQueryOptions = {}): Promise<StoreClusterListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'cluster_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await storeClusterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.STORE_CLUSTER,
        MenuRoute.STORE_CLUSTERS,
        entityIds,
        includeApproval
      );

      const pagination = buildPaginationMeta(page, limit, total);

      return {
        data,
        pendingByEntityId,
        pendingCreates,
        pagination,
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching storeClusters:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return storeClusterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching storeCluster with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: StoreClusterUpdatePayload,
    actor: ApprovalActor
  ): Promise<StoreClusterMutationResult | null> {
    try {
      const existing = await storeClusterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.STORE_CLUSTER,
          menuRoute: MenuRoute.STORE_CLUSTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeClusterToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadStoreCluster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreCluster updated: id ${id}`);
      } else {
        logger.info(`StoreCluster update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating storeCluster with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<StoreClusterMutationResult | null> {
    try {
      const existing = await storeClusterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('StoreCluster is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.STORE_CLUSTER,
          menuRoute: MenuRoute.STORE_CLUSTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeClusterToSnapshot(existing),
        },
        (entityId) => this.loadStoreCluster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreCluster deleted (soft): id ${id}`);
      } else {
        logger.info(`StoreCluster delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting storeCluster with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: StoreClusterQueryOptions = {}): Promise<{
    data: StoreCluster[];
    pagination: StoreClusterListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'cluster_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await storeClusterRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active storeClusters:');
      throw error;
    }
  }

  async exportToExcel(options: StoreClusterExportOptions = {}): Promise<StoreClusterExportResult> {
    try {
      const filter: StoreClusterListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await storeClusterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        cluster_name: record.clusterName,


        cluster_id: record.clusterId,


        store_name: record.storeName,


        pricing_group: record.pricingGroup,


        menu_mapping: record.menuMapping,


        cluster_state: record.clusterState,


        status: record.status === StoreClusterStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'StoreClusters',
        columns: STORE_CLUSTER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`StoreCluster export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('store-clusters-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting storeClusters to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<StoreCluster | null> {
    try {
      const existing = await storeClusterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toStoreClusterStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await storeClusterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`StoreCluster status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating storeCluster status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(STORE_CLUSTER_IMPORT_COLUMNS, format, 'store-clusters');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, STORE_CLUSTER_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const cluster_name = String(row.cluster_name || '').trim();

        if (!cluster_name) {
          throw new Error('cluster_name is required');
        }


        const cluster_id = String(row.cluster_id || '').trim();

        if (!cluster_id) {
          throw new Error('cluster_id is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const pricing_group = String(row.pricing_group || '').trim();

        if (!pricing_group) {
          throw new Error('pricing_group is required');
        }


        const menu_mapping = String(row.menu_mapping || '').trim();

        if (!menu_mapping) {
          throw new Error('menu_mapping is required');
        }


        const cluster_state = String(row.cluster_state || '').trim();

        if (!cluster_state) {
          throw new Error('cluster_state is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          cluster_name,

          cluster_id,

          store_name,

          pricing_group,

          menu_mapping,

          cluster_state,

          status,
        };


        const mutation = await this.create(payload, actor);
        if (mutation.kind === 'pending') {
          result.pending += 1;
        } else {
          result.created += 1;
        }

      } catch (error) {
        result.failed += 1;
        result.errors.push({
          row: rowNum,
          message: getErrorMessage(error) || 'Import row failed',
        });
      }
    }

    return result;
  }

  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const request = await approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.STORE_CLUSTER,
      'storeCluster',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.STORE_CLUSTER,
      'storeCluster',
      actor,
      reason
    );
  }
}

export default new StoreClusterService();
