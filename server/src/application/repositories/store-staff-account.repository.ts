
/**
 * StoreStaffAccount Repository
 * Data access layer for storeStaffAccount operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { StoreStaffAccount, Prisma } from '@prisma/client';
import { StoreStaffAccountStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/storeStaffAccount-search.json';
const FALLBACK_SEARCH_FIELDS = ['staffName', 'userId', 'roleName', 'storeName', 'phone'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['staffName', 'userId', 'roleName', 'storeName', 'phone']);

export type StoreStaffAccountListFilter = {
  search?: string;
  status?: StoreStaffAccountStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.StoreStaffAccountOrderByWithRelationInput> = {
  id: 'id',

  staff_name: 'staffName',

  staffName: 'staffName',


  user_id: 'userId',

  userId: 'userId',


  role_name: 'roleName',

  roleName: 'roleName',


  store_name: 'storeName',

  storeName: 'storeName',


  phone: 'phone',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.StoreStaffAccountOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { staffName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): StoreStaffAccountStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in StoreStaffAccountStatus ? (normalized as StoreStaffAccountStatus) : undefined;
}

/** Repository for storeStaffAccount CRUD queries */
export class StoreStaffAccountRepository extends BaseRepository<StoreStaffAccount> {
  /** Initialize repository against the storeStaffAccount Prisma model */
  constructor() {
    super('storeStaffAccount');
  }

  private async buildListWhere(filter?: StoreStaffAccountListFilter): Promise<Prisma.StoreStaffAccountWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.StoreStaffAccountWhereInput>({})
      : withApprovedOnly<Prisma.StoreStaffAccountWhereInput>({});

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

  async findById(id: number | string): Promise<StoreStaffAccount | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.storeStaffAccount.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: StoreStaffAccountStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeStaffAccount by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<StoreStaffAccount | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.storeStaffAccount.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeStaffAccount by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<StoreStaffAccount | null> {
    try {
      return await prisma.storeStaffAccount.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding storeStaffAccount by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: StoreStaffAccountListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.storeStaffAccount.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.storeStaffAccount.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding storeStaffAccount records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: StoreStaffAccountListFilter): Promise<StoreStaffAccount[]> {
    try {
      return await prisma.storeStaffAccount.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeStaffAccount records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<StoreStaffAccountListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: StoreStaffAccountStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create storeStaffAccount
   */
  async create(data: Prisma.StoreStaffAccountCreateInput): Promise<StoreStaffAccount> {
    try {
      return await prisma.storeStaffAccount.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating storeStaffAccount:');
      throw error;
    }
  }

  /**
   * Update storeStaffAccount
   */
  async update(id: number, data: Prisma.StoreStaffAccountUpdateInput): Promise<StoreStaffAccount> {
    try {
      return await prisma.storeStaffAccount.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating storeStaffAccount:');
      throw error;
    }
  }

  /**
   * Soft delete storeStaffAccount by setting deleted_at
   */
  async softDeleteStoreStaffAccount(id: number): Promise<StoreStaffAccount> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const storeStaffAccountRepository = new StoreStaffAccountRepository();

export default storeStaffAccountRepository;
