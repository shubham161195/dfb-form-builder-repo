
/**
 * LoyaltyScheme Repository
 * Data access layer for loyaltyScheme operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { LoyaltyScheme, Prisma } from '@prisma/client';
import { LoyaltySchemeStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/loyaltyScheme-search.json';
const FALLBACK_SEARCH_FIELDS = ['customerName', 'tierName', 'email', 'phone', 'loyaltyNumber', 'offerName', 'city', 'startDate', 'endDate'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['customerName', 'tierName', 'email', 'phone', 'loyaltyNumber', 'offerName', 'city', 'startDate', 'endDate']);

export type LoyaltySchemeListFilter = {
  search?: string;
  status?: LoyaltySchemeStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.LoyaltySchemeOrderByWithRelationInput> = {
  id: 'id',

  customer_name: 'customerName',

  customerName: 'customerName',


  tier_name: 'tierName',

  tierName: 'tierName',


  email: 'email',


  phone: 'phone',


  loyalty_number: 'loyaltyNumber',

  loyaltyNumber: 'loyaltyNumber',


  points_per_hundred: 'pointsPerHundred',

  pointsPerHundred: 'pointsPerHundred',


  spend_threshold: 'spendThreshold',

  spendThreshold: 'spendThreshold',


  offer_name: 'offerName',

  offerName: 'offerName',


  city: 'city',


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
): Prisma.LoyaltySchemeOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { customerName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): LoyaltySchemeStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in LoyaltySchemeStatus ? (normalized as LoyaltySchemeStatus) : undefined;
}

/** Repository for loyaltyScheme CRUD queries */
export class LoyaltySchemeRepository extends BaseRepository<LoyaltyScheme> {
  /** Initialize repository against the loyaltyScheme Prisma model */
  constructor() {
    super('loyaltyScheme');
  }

  private async buildListWhere(filter?: LoyaltySchemeListFilter): Promise<Prisma.LoyaltySchemeWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.LoyaltySchemeWhereInput>({})
      : withApprovedOnly<Prisma.LoyaltySchemeWhereInput>({});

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

  async findById(id: number | string): Promise<LoyaltyScheme | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.loyaltyScheme.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: LoyaltySchemeStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding loyaltyScheme by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<LoyaltyScheme | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.loyaltyScheme.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding loyaltyScheme by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<LoyaltyScheme | null> {
    try {
      return await prisma.loyaltyScheme.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding loyaltyScheme by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: LoyaltySchemeListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.loyaltyScheme.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.loyaltyScheme.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding loyaltyScheme records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: LoyaltySchemeListFilter): Promise<LoyaltyScheme[]> {
    try {
      return await prisma.loyaltyScheme.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding loyaltyScheme records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<LoyaltySchemeListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: LoyaltySchemeStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create loyaltyScheme
   */
  async create(data: Prisma.LoyaltySchemeCreateInput): Promise<LoyaltyScheme> {
    try {
      return await prisma.loyaltyScheme.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating loyaltyScheme:');
      throw error;
    }
  }

  /**
   * Update loyaltyScheme
   */
  async update(id: number, data: Prisma.LoyaltySchemeUpdateInput): Promise<LoyaltyScheme> {
    try {
      return await prisma.loyaltyScheme.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating loyaltyScheme:');
      throw error;
    }
  }

  /**
   * Soft delete loyaltyScheme by setting deleted_at
   */
  async softDeleteLoyaltyScheme(id: number): Promise<LoyaltyScheme> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const loyaltySchemeRepository = new LoyaltySchemeRepository();

export default loyaltySchemeRepository;
