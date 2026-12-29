
/**
 * StoreCluster Repository
 * Data access layer for storeCluster operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { StoreCluster, Prisma } from '@prisma/client';
import { StoreClusterStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/storeCluster-search.json';
const FALLBACK_SEARCH_FIELDS = ['clusterName', 'clusterId', 'storeName', 'pricingGroup', 'menuMapping', 'clusterState'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['clusterName', 'clusterId', 'storeName', 'pricingGroup', 'menuMapping', 'clusterState']);

export type StoreClusterListFilter = {
  search?: string;
  status?: StoreClusterStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.StoreClusterOrderByWithRelationInput> = {
  id: 'id',

  cluster_name: 'clusterName',

  clusterName: 'clusterName',


  cluster_id: 'clusterId',

  clusterId: 'clusterId',


  store_name: 'storeName',

  storeName: 'storeName',


  pricing_group: 'pricingGroup',

  pricingGroup: 'pricingGroup',


  menu_mapping: 'menuMapping',

  menuMapping: 'menuMapping',


  cluster_state: 'clusterState',

  clusterState: 'clusterState',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.StoreClusterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { clusterName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): StoreClusterStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in StoreClusterStatus ? (normalized as StoreClusterStatus) : undefined;
}

/** Repository for storeCluster CRUD queries */
export class StoreClusterRepository extends BaseRepository<StoreCluster> {
  /** Initialize repository against the storeCluster Prisma model */
  constructor() {
    super('storeCluster');
  }

  private async buildListWhere(filter?: StoreClusterListFilter): Promise<Prisma.StoreClusterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.StoreClusterWhereInput>({})
      : withApprovedOnly<Prisma.StoreClusterWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson({
        configKey: SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_SEARCH_FIELDS,
        allowlist: [...SEARCH_FIELD_ALLOWLIST],
        search: filter.search,
      });
    }

    if (filter?.status !== undefined) {
      const normalized =
        typeof filter.status === 'string'
          ? normalizeStatus(filter.status)
          : filter.status;
      if (normalized) {
        where.status = normalized;
      }
    }


    return where;
  }

  async findById(id: number | string): Promise<StoreCluster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.storeCluster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: StoreClusterStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeCluster by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<StoreCluster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.storeCluster.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeCluster by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<StoreCluster | null> {
    try {
      return await prisma.storeCluster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding storeCluster by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: StoreClusterListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.storeCluster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.storeCluster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding storeCluster records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: StoreClusterListFilter): Promise<StoreCluster[]> {
    try {
      return await prisma.storeCluster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeCluster records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<StoreClusterListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: StoreClusterStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create storeCluster
   */
  async create(data: Prisma.StoreClusterCreateInput): Promise<StoreCluster> {
    try {
      return await prisma.storeCluster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating storeCluster:');
      throw error;
    }
  }

  /**
   * Update storeCluster
   */
  async update(id: number, data: Prisma.StoreClusterUpdateInput): Promise<StoreCluster> {
    try {
      return await prisma.storeCluster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating storeCluster:');
      throw error;
    }
  }

  /**
   * Soft delete storeCluster by setting deleted_at
   */
  async softDeleteStoreCluster(id: number): Promise<StoreCluster> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const storeClusterRepository = new StoreClusterRepository();

export default storeClusterRepository;
