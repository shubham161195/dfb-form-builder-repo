
/**
 * BosStore Repository
 * Data access layer for bosStore operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { BosStore, Prisma } from '@prisma/client';
import { BosStoreStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/bosStore-search.json';
const FALLBACK_SEARCH_FIELDS = ['storeName', 'storeId', 'deliveryEnabled', 'kioskEnabled', 'localVendor', 'stockAlert'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['storeName', 'storeId', 'deliveryEnabled', 'kioskEnabled', 'localVendor', 'stockAlert']);

export type BosStoreListFilter = {
  search?: string;
  status?: BosStoreStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.BosStoreOrderByWithRelationInput> = {
  id: 'id',

  store_name: 'storeName',

  storeName: 'storeName',


  store_id: 'storeId',

  storeId: 'storeId',


  delivery_enabled: 'deliveryEnabled',

  deliveryEnabled: 'deliveryEnabled',


  kiosk_enabled: 'kioskEnabled',

  kioskEnabled: 'kioskEnabled',


  staff_count: 'staffCount',

  staffCount: 'staffCount',


  local_vendor: 'localVendor',

  localVendor: 'localVendor',


  stock_alert: 'stockAlert',

  stockAlert: 'stockAlert',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.BosStoreOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { storeName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): BosStoreStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in BosStoreStatus ? (normalized as BosStoreStatus) : undefined;
}

/** Repository for bosStore CRUD queries */
export class BosStoreRepository extends BaseRepository<BosStore> {
  /** Initialize repository against the bosStore Prisma model */
  constructor() {
    super('bosStore');
  }

  private async buildListWhere(filter?: BosStoreListFilter): Promise<Prisma.BosStoreWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.BosStoreWhereInput>({})
      : withApprovedOnly<Prisma.BosStoreWhereInput>({});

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

  async findById(id: number | string): Promise<BosStore | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.bosStore.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: BosStoreStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding bosStore by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<BosStore | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.bosStore.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding bosStore by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<BosStore | null> {
    try {
      return await prisma.bosStore.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding bosStore by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: BosStoreListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.bosStore.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.bosStore.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding bosStore records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: BosStoreListFilter): Promise<BosStore[]> {
    try {
      return await prisma.bosStore.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding bosStore records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<BosStoreListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: BosStoreStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create bosStore
   */
  async create(data: Prisma.BosStoreCreateInput): Promise<BosStore> {
    try {
      return await prisma.bosStore.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating bosStore:');
      throw error;
    }
  }

  /**
   * Update bosStore
   */
  async update(id: number, data: Prisma.BosStoreUpdateInput): Promise<BosStore> {
    try {
      return await prisma.bosStore.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating bosStore:');
      throw error;
    }
  }

  /**
   * Soft delete bosStore by setting deleted_at
   */
  async softDeleteBosStore(id: number): Promise<BosStore> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const bosStoreRepository = new BosStoreRepository();

export default bosStoreRepository;
