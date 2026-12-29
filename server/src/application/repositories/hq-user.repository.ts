
/**
 * HqUser Repository
 * Data access layer for hqUser operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { HqUser, Prisma } from '@prisma/client';
import { HqUserStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/hqUser-search.json';
const FALLBACK_SEARCH_FIELDS = ['fullName', 'email', 'phone', 'roleName', 'region', 'storeName', 'auditNotes'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['fullName', 'email', 'phone', 'roleName', 'region', 'storeName', 'auditNotes']);

export type HqUserListFilter = {
  search?: string;
  status?: HqUserStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.HqUserOrderByWithRelationInput> = {
  id: 'id',

  full_name: 'fullName',

  fullName: 'fullName',


  email: 'email',


  phone: 'phone',


  role_name: 'roleName',

  roleName: 'roleName',


  region: 'region',


  store_name: 'storeName',

  storeName: 'storeName',


  audit_notes: 'auditNotes',

  auditNotes: 'auditNotes',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.HqUserOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { fullName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): HqUserStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in HqUserStatus ? (normalized as HqUserStatus) : undefined;
}

/** Repository for hqUser CRUD queries */
export class HqUserRepository extends BaseRepository<HqUser> {
  /** Initialize repository against the hqUser Prisma model */
  constructor() {
    super('hqUser');
  }

  private async buildListWhere(filter?: HqUserListFilter): Promise<Prisma.HqUserWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.HqUserWhereInput>({})
      : withApprovedOnly<Prisma.HqUserWhereInput>({});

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

  async findById(id: number | string): Promise<HqUser | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.hqUser.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: HqUserStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding hqUser by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<HqUser | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.hqUser.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding hqUser by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<HqUser | null> {
    try {
      return await prisma.hqUser.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding hqUser by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: HqUserListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.hqUser.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.hqUser.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding hqUser records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: HqUserListFilter): Promise<HqUser[]> {
    try {
      return await prisma.hqUser.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding hqUser records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<HqUserListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: HqUserStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create hqUser
   */
  async create(data: Prisma.HqUserCreateInput): Promise<HqUser> {
    try {
      return await prisma.hqUser.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating hqUser:');
      throw error;
    }
  }

  /**
   * Update hqUser
   */
  async update(id: number, data: Prisma.HqUserUpdateInput): Promise<HqUser> {
    try {
      return await prisma.hqUser.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating hqUser:');
      throw error;
    }
  }

  /**
   * Soft delete hqUser by setting deleted_at
   */
  async softDeleteHqUser(id: number): Promise<HqUser> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const hqUserRepository = new HqUserRepository();

export default hqUserRepository;
