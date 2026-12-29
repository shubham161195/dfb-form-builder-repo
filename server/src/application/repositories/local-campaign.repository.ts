
/**
 * LocalCampaign Repository
 * Data access layer for localCampaign operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { LocalCampaign, Prisma } from '@prisma/client';
import { LocalCampaignStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/localCampaign-search.json';
const FALLBACK_SEARCH_FIELDS = ['offerName', 'offerType', 'storeName', 'startDate', 'endDate'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['offerName', 'offerType', 'storeName', 'startDate', 'endDate']);

export type LocalCampaignListFilter = {
  search?: string;
  status?: LocalCampaignStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.LocalCampaignOrderByWithRelationInput> = {
  id: 'id',

  offer_name: 'offerName',

  offerName: 'offerName',


  offer_type: 'offerType',

  offerType: 'offerType',


  store_name: 'storeName',

  storeName: 'storeName',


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
): Prisma.LocalCampaignOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { offerName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): LocalCampaignStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in LocalCampaignStatus ? (normalized as LocalCampaignStatus) : undefined;
}

/** Repository for localCampaign CRUD queries */
export class LocalCampaignRepository extends BaseRepository<LocalCampaign> {
  /** Initialize repository against the localCampaign Prisma model */
  constructor() {
    super('localCampaign');
  }

  private async buildListWhere(filter?: LocalCampaignListFilter): Promise<Prisma.LocalCampaignWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.LocalCampaignWhereInput>({})
      : withApprovedOnly<Prisma.LocalCampaignWhereInput>({});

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

  async findById(id: number | string): Promise<LocalCampaign | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.localCampaign.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: LocalCampaignStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding localCampaign by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<LocalCampaign | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.localCampaign.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding localCampaign by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<LocalCampaign | null> {
    try {
      return await prisma.localCampaign.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding localCampaign by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: LocalCampaignListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.localCampaign.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.localCampaign.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding localCampaign records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: LocalCampaignListFilter): Promise<LocalCampaign[]> {
    try {
      return await prisma.localCampaign.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding localCampaign records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<LocalCampaignListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: LocalCampaignStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create localCampaign
   */
  async create(data: Prisma.LocalCampaignCreateInput): Promise<LocalCampaign> {
    try {
      return await prisma.localCampaign.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating localCampaign:');
      throw error;
    }
  }

  /**
   * Update localCampaign
   */
  async update(id: number, data: Prisma.LocalCampaignUpdateInput): Promise<LocalCampaign> {
    try {
      return await prisma.localCampaign.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating localCampaign:');
      throw error;
    }
  }

  /**
   * Soft delete localCampaign by setting deleted_at
   */
  async softDeleteLocalCampaign(id: number): Promise<LocalCampaign> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const localCampaignRepository = new LocalCampaignRepository();

export default localCampaignRepository;
