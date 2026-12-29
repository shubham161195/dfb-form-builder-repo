
/**
 * PricePlan Repository
 * Data access layer for pricePlan operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { PricePlan, Prisma } from '@prisma/client';
import { PricePlanStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/pricePlan-search.json';
const FALLBACK_SEARCH_FIELDS = ['skuName', 'clusterName', 'channel', 'region', 'storeName', 'startDate', 'endDate'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['skuName', 'clusterName', 'channel', 'region', 'storeName', 'startDate', 'endDate']);

export type PricePlanListFilter = {
  search?: string;
  status?: PricePlanStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.PricePlanOrderByWithRelationInput> = {
  id: 'id',

  sku_name: 'skuName',

  skuName: 'skuName',


  cluster_name: 'clusterName',

  clusterName: 'clusterName',


  base_price: 'basePrice',

  basePrice: 'basePrice',


  channel: 'channel',


  region: 'region',


  store_name: 'storeName',

  storeName: 'storeName',


  promo_price: 'promoPrice',

  promoPrice: 'promoPrice',


  start_date: 'startDate',

  startDate: 'startDate',


  end_date: 'endDate',

  endDate: 'endDate',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.PricePlanOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { skuName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): PricePlanStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in PricePlanStatus ? (normalized as PricePlanStatus) : undefined;
}

/** Repository for pricePlan CRUD queries */
export class PricePlanRepository extends BaseRepository<PricePlan> {
  /** Initialize repository against the pricePlan Prisma model */
  constructor() {
    super('pricePlan');
  }

  private async buildListWhere(filter?: PricePlanListFilter): Promise<Prisma.PricePlanWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.PricePlanWhereInput>({})
      : withApprovedOnly<Prisma.PricePlanWhereInput>({});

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

  async findById(id: number | string): Promise<PricePlan | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.pricePlan.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: PricePlanStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding pricePlan by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<PricePlan | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.pricePlan.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding pricePlan by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<PricePlan | null> {
    try {
      return await prisma.pricePlan.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding pricePlan by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: PricePlanListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.pricePlan.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.pricePlan.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding pricePlan records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: PricePlanListFilter): Promise<PricePlan[]> {
    try {
      return await prisma.pricePlan.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding pricePlan records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<PricePlanListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: PricePlanStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create pricePlan
   */
  async create(data: Prisma.PricePlanCreateInput): Promise<PricePlan> {
    try {
      return await prisma.pricePlan.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating pricePlan:');
      throw error;
    }
  }

  /**
   * Update pricePlan
   */
  async update(id: number, data: Prisma.PricePlanUpdateInput): Promise<PricePlan> {
    try {
      return await prisma.pricePlan.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating pricePlan:');
      throw error;
    }
  }

  /**
   * Soft delete pricePlan by setting deleted_at
   */
  async softDeletePricePlan(id: number): Promise<PricePlan> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const pricePlanRepository = new PricePlanRepository();

export default pricePlanRepository;
