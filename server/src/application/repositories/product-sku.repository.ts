
/**
 * ProductSku Repository
 * Data access layer for productSku operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { ProductSku, Prisma } from '@prisma/client';
import { ProductSkuStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/productSku-search.json';
const FALLBACK_SEARCH_FIELDS = ['skuName', 'skuId', 'category', 'details', 'startDate', 'endDate', 'sizeVariant', 'recipeName', 'storeAvailability'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['skuName', 'skuId', 'category', 'details', 'startDate', 'endDate', 'sizeVariant', 'recipeName', 'storeAvailability']);

export type ProductSkuListFilter = {
  search?: string;
  status?: ProductSkuStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.ProductSkuOrderByWithRelationInput> = {
  id: 'id',

  sku_name: 'skuName',

  skuName: 'skuName',


  sku_id: 'skuId',

  skuId: 'skuId',


  category: 'category',


  details: 'details',


  start_date: 'startDate',

  startDate: 'startDate',


  end_date: 'endDate',

  endDate: 'endDate',


  size_variant: 'sizeVariant',

  sizeVariant: 'sizeVariant',


  recipe_name: 'recipeName',

  recipeName: 'recipeName',


  base_price: 'basePrice',

  basePrice: 'basePrice',


  store_availability: 'storeAvailability',

  storeAvailability: 'storeAvailability',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.ProductSkuOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { skuName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): ProductSkuStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in ProductSkuStatus ? (normalized as ProductSkuStatus) : undefined;
}

/** Repository for productSku CRUD queries */
export class ProductSkuRepository extends BaseRepository<ProductSku> {
  /** Initialize repository against the productSku Prisma model */
  constructor() {
    super('productSku');
  }

  private async buildListWhere(filter?: ProductSkuListFilter): Promise<Prisma.ProductSkuWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.ProductSkuWhereInput>({})
      : withApprovedOnly<Prisma.ProductSkuWhereInput>({});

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

  async findById(id: number | string): Promise<ProductSku | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.productSku.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: ProductSkuStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding productSku by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<ProductSku | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.productSku.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding productSku by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<ProductSku | null> {
    try {
      return await prisma.productSku.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding productSku by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: ProductSkuListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.productSku.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.productSku.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding productSku records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: ProductSkuListFilter): Promise<ProductSku[]> {
    try {
      return await prisma.productSku.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding productSku records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<ProductSkuListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: ProductSkuStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create productSku
   */
  async create(data: Prisma.ProductSkuCreateInput): Promise<ProductSku> {
    try {
      return await prisma.productSku.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating productSku:');
      throw error;
    }
  }

  /**
   * Update productSku
   */
  async update(id: number, data: Prisma.ProductSkuUpdateInput): Promise<ProductSku> {
    try {
      return await prisma.productSku.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating productSku:');
      throw error;
    }
  }

  /**
   * Soft delete productSku by setting deleted_at
   */
  async softDeleteProductSku(id: number): Promise<ProductSku> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const productSkuRepository = new ProductSkuRepository();

export default productSkuRepository;
