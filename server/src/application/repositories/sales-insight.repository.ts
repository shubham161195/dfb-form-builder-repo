
/**
 * SalesInsight Repository
 * Data access layer for salesInsight operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { SalesInsight, Prisma } from '@prisma/client';
import { SalesInsightStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/salesInsight-search.json';
const FALLBACK_SEARCH_FIELDS = ['reportName', 'storeName', 'productName', 'period', 'mailerNote'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['reportName', 'storeName', 'productName', 'period', 'mailerNote']);

export type SalesInsightListFilter = {
  search?: string;
  status?: SalesInsightStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.SalesInsightOrderByWithRelationInput> = {
  id: 'id',

  report_name: 'reportName',

  reportName: 'reportName',


  store_name: 'storeName',

  storeName: 'storeName',


  product_name: 'productName',

  productName: 'productName',


  period: 'period',


  sales_amount: 'salesAmount',

  salesAmount: 'salesAmount',


  mailer_note: 'mailerNote',

  mailerNote: 'mailerNote',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.SalesInsightOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { reportName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): SalesInsightStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in SalesInsightStatus ? (normalized as SalesInsightStatus) : undefined;
}

/** Repository for salesInsight CRUD queries */
export class SalesInsightRepository extends BaseRepository<SalesInsight> {
  /** Initialize repository against the salesInsight Prisma model */
  constructor() {
    super('salesInsight');
  }

  private async buildListWhere(filter?: SalesInsightListFilter): Promise<Prisma.SalesInsightWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.SalesInsightWhereInput>({})
      : withApprovedOnly<Prisma.SalesInsightWhereInput>({});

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

  async findById(id: number | string): Promise<SalesInsight | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.salesInsight.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: SalesInsightStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding salesInsight by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<SalesInsight | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.salesInsight.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding salesInsight by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<SalesInsight | null> {
    try {
      return await prisma.salesInsight.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding salesInsight by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: SalesInsightListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.salesInsight.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.salesInsight.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding salesInsight records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: SalesInsightListFilter): Promise<SalesInsight[]> {
    try {
      return await prisma.salesInsight.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding salesInsight records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<SalesInsightListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: SalesInsightStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create salesInsight
   */
  async create(data: Prisma.SalesInsightCreateInput): Promise<SalesInsight> {
    try {
      return await prisma.salesInsight.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating salesInsight:');
      throw error;
    }
  }

  /**
   * Update salesInsight
   */
  async update(id: number, data: Prisma.SalesInsightUpdateInput): Promise<SalesInsight> {
    try {
      return await prisma.salesInsight.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating salesInsight:');
      throw error;
    }
  }

  /**
   * Soft delete salesInsight by setting deleted_at
   */
  async softDeleteSalesInsight(id: number): Promise<SalesInsight> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const salesInsightRepository = new SalesInsightRepository();

export default salesInsightRepository;
