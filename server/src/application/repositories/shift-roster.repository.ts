
/**
 * ShiftRoster Repository
 * Data access layer for shiftRoster operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { ShiftRoster, Prisma } from '@prisma/client';
import { ShiftRosterStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/shiftRoster-search.json';
const FALLBACK_SEARCH_FIELDS = ['staffName', 'shiftDay', 'shiftDate', 'startTime', 'endTime', 'storeName'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['staffName', 'shiftDay', 'shiftDate', 'startTime', 'endTime', 'storeName']);

export type ShiftRosterListFilter = {
  search?: string;
  status?: ShiftRosterStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.ShiftRosterOrderByWithRelationInput> = {
  id: 'id',

  staff_name: 'staffName',

  staffName: 'staffName',


  shift_day: 'shiftDay',

  shiftDay: 'shiftDay',


  shift_date: 'shiftDate',

  shiftDate: 'shiftDate',


  start_time: 'startTime',

  startTime: 'startTime',


  end_time: 'endTime',

  endTime: 'endTime',


  store_name: 'storeName',

  storeName: 'storeName',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.ShiftRosterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { staffName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): ShiftRosterStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in ShiftRosterStatus ? (normalized as ShiftRosterStatus) : undefined;
}

/** Repository for shiftRoster CRUD queries */
export class ShiftRosterRepository extends BaseRepository<ShiftRoster> {
  /** Initialize repository against the shiftRoster Prisma model */
  constructor() {
    super('shiftRoster');
  }

  private async buildListWhere(filter?: ShiftRosterListFilter): Promise<Prisma.ShiftRosterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.ShiftRosterWhereInput>({})
      : withApprovedOnly<Prisma.ShiftRosterWhereInput>({});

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

  async findById(id: number | string): Promise<ShiftRoster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.shiftRoster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: ShiftRosterStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding shiftRoster by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<ShiftRoster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.shiftRoster.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding shiftRoster by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<ShiftRoster | null> {
    try {
      return await prisma.shiftRoster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding shiftRoster by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: ShiftRosterListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.shiftRoster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.shiftRoster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding shiftRoster records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: ShiftRosterListFilter): Promise<ShiftRoster[]> {
    try {
      return await prisma.shiftRoster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding shiftRoster records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<ShiftRosterListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: ShiftRosterStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create shiftRoster
   */
  async create(data: Prisma.ShiftRosterCreateInput): Promise<ShiftRoster> {
    try {
      return await prisma.shiftRoster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating shiftRoster:');
      throw error;
    }
  }

  /**
   * Update shiftRoster
   */
  async update(id: number, data: Prisma.ShiftRosterUpdateInput): Promise<ShiftRoster> {
    try {
      return await prisma.shiftRoster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating shiftRoster:');
      throw error;
    }
  }

  /**
   * Soft delete shiftRoster by setting deleted_at
   */
  async softDeleteShiftRoster(id: number): Promise<ShiftRoster> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const shiftRosterRepository = new ShiftRosterRepository();

export default shiftRosterRepository;
