
/**
 * ShiftMaster Repository
 * Data access layer for shift_master operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { ShiftMaster, Prisma } from '@prisma/client';
import { ShiftMasterStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/shift-master-search.json';
const FALLBACK_SEARCH_FIELDS = ['name'] as const;
const SEARCH_FIELD_ALLOWLIST = ['name'] as const;

export type ShiftMasterListFilter = {
  search?: string;
  status?: ShiftMasterStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.ShiftMasterOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  star_time: 'starTime',

  starTime: 'starTime',


  end_time: 'endTime',

  endTime: 'endTime',


  branch_id: 'branchId',

  branchId: 'branchId',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.ShiftMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): ShiftMasterStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in ShiftMasterStatus ? (normalized as ShiftMasterStatus) : undefined;
}

/** Repository for shift_master CRUD queries */
export class ShiftMasterRepository extends BaseRepository<ShiftMaster> {
  /** Initialize repository against the shiftMaster Prisma model */
  constructor() {
    super('shiftMaster');
  }

  private async buildListWhere(filter?: ShiftMasterListFilter): Promise<Prisma.ShiftMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.ShiftMasterWhereInput>({})
      : withApprovedOnly<Prisma.ShiftMasterWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.ShiftMasterWhereInput>({
        configKey: SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_SEARCH_FIELDS,
        allowlist: SEARCH_FIELD_ALLOWLIST,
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

  async findById(id: number | string): Promise<ShiftMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.shiftMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: ShiftMasterStatus.ACTIVE,
        }),

        include: { branch: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding shift_master by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<ShiftMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.shiftMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),

        include: { branch: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding shift_master by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<ShiftMaster | null> {
    try {
      return await prisma.shiftMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding shift_master by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: ShiftMasterListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.shiftMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

          include: { branch: true },

        }),
        prisma.shiftMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding shift_master records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: ShiftMasterListFilter): Promise<ShiftMaster[]> {
    try {
      return await prisma.shiftMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

        include: { branch: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding shift_master records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<ShiftMasterListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: ShiftMasterStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create shift_master
   */
  async create(data: Prisma.ShiftMasterCreateInput): Promise<ShiftMaster> {
    try {
      return await prisma.shiftMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating shift_master:');
      throw error;
    }
  }

  /**
   * Update shift_master
   */
  async update(id: number, data: Prisma.ShiftMasterUpdateInput): Promise<ShiftMaster> {
    try {
      return await prisma.shiftMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating shift_master:');
      throw error;
    }
  }

  /**
   * Soft delete shift_master by setting deleted_at
   */
  async softDeleteShiftMaster(id: number): Promise<ShiftMaster> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.ShiftMasterWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.shiftMaster.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if shift_master name exists:');
      throw error;
    }
  }

  /**
   * Find shift_master by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<ShiftMaster | null> {
    try {
      return await prisma.shiftMaster.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding shift_master by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const shiftMasterRepository = new ShiftMasterRepository();

export default shiftMasterRepository;
