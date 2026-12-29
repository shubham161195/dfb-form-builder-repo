
/**
 * StockOrder Repository
 * Data access layer for stockOrder operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { StockOrder, Prisma } from '@prisma/client';
import { StockOrderStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/stockOrder-search.json';
const FALLBACK_SEARCH_FIELDS = ['orderId', 'storeName', 'itemName', 'orderStatus', 'paymentMethod', 'expiryDate'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['orderId', 'storeName', 'itemName', 'orderStatus', 'paymentMethod', 'expiryDate']);

export type StockOrderListFilter = {
  search?: string;
  status?: StockOrderStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.StockOrderOrderByWithRelationInput> = {
  id: 'id',

  order_id: 'orderId',

  orderId: 'orderId',


  store_name: 'storeName',

  storeName: 'storeName',


  item_name: 'itemName',

  itemName: 'itemName',


  quantity: 'quantity',


  item_price: 'itemPrice',

  itemPrice: 'itemPrice',


  order_status: 'orderStatus',

  orderStatus: 'orderStatus',


  payment_method: 'paymentMethod',

  paymentMethod: 'paymentMethod',


  reorder_level: 'reorderLevel',

  reorderLevel: 'reorderLevel',


  expiry_date: 'expiryDate',

  expiryDate: 'expiryDate',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.StockOrderOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { orderId: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): StockOrderStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in StockOrderStatus ? (normalized as StockOrderStatus) : undefined;
}

/** Repository for stockOrder CRUD queries */
export class StockOrderRepository extends BaseRepository<StockOrder> {
  /** Initialize repository against the stockOrder Prisma model */
  constructor() {
    super('stockOrder');
  }

  private async buildListWhere(filter?: StockOrderListFilter): Promise<Prisma.StockOrderWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.StockOrderWhereInput>({})
      : withApprovedOnly<Prisma.StockOrderWhereInput>({});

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

  async findById(id: number | string): Promise<StockOrder | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.stockOrder.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: StockOrderStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding stockOrder by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<StockOrder | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.stockOrder.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding stockOrder by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<StockOrder | null> {
    try {
      return await prisma.stockOrder.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding stockOrder by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: StockOrderListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.stockOrder.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.stockOrder.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding stockOrder records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: StockOrderListFilter): Promise<StockOrder[]> {
    try {
      return await prisma.stockOrder.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding stockOrder records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<StockOrderListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: StockOrderStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create stockOrder
   */
  async create(data: Prisma.StockOrderCreateInput): Promise<StockOrder> {
    try {
      return await prisma.stockOrder.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating stockOrder:');
      throw error;
    }
  }

  /**
   * Update stockOrder
   */
  async update(id: number, data: Prisma.StockOrderUpdateInput): Promise<StockOrder> {
    try {
      return await prisma.stockOrder.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating stockOrder:');
      throw error;
    }
  }

  /**
   * Soft delete stockOrder by setting deleted_at
   */
  async softDeleteStockOrder(id: number): Promise<StockOrder> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const stockOrderRepository = new StockOrderRepository();

export default stockOrderRepository;
