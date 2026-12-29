
/**
 * RoTypes Repository
 * Data access layer for ro_types operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { RoTypes, Prisma } from '@prisma/client';
import { RoTypesStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/ro-types-search.json';
const FALLBACK_SEARCH_FIELDS = ['name'] as const;
const SEARCH_FIELD_ALLOWLIST = ['name'] as const;

export type RoTypesListFilter = {
  search?: string;
  status?: RoTypesStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.RoTypesOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.RoTypesOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): RoTypesStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in RoTypesStatus ? (normalized as RoTypesStatus) : undefined;
}

/** Repository for ro_types CRUD queries */
export class RoTypesRepository extends BaseRepository<RoTypes> {
  /** Initialize repository against the roTypes Prisma model */
  constructor() {
    super('roTypes');
  }

  private async buildListWhere(filter?: RoTypesListFilter): Promise<Prisma.RoTypesWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.RoTypesWhereInput>({})
      : withApprovedOnly<Prisma.RoTypesWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.RoTypesWhereInput>({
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

  async findById(id: number | string): Promise<RoTypes | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.roTypes.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: RoTypesStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_types by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<RoTypes | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.roTypes.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_types by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<RoTypes | null> {
    try {
      return await prisma.roTypes.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_types by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: RoTypesListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.roTypes.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.roTypes.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding ro_types records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: RoTypesListFilter): Promise<RoTypes[]> {
    try {
      return await prisma.roTypes.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_types records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<RoTypesListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: RoTypesStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create ro_types
   */
  async create(data: Prisma.RoTypesCreateInput): Promise<RoTypes> {
    try {
      return await prisma.roTypes.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating ro_types:');
      throw error;
    }
  }

  /**
   * Update ro_types
   */
  async update(id: number, data: Prisma.RoTypesUpdateInput): Promise<RoTypes> {
    try {
      return await prisma.roTypes.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating ro_types:');
      throw error;
    }
  }

  /**
   * Soft delete ro_types by setting deleted_at
   */
  async softDeleteRoTypes(id: number): Promise<RoTypes> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.RoTypesWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.roTypes.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if ro_types name exists:');
      throw error;
    }
  }

  /**
   * Find ro_types by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<RoTypes | null> {
    try {
      return await prisma.roTypes.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_types by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const roTypesRepository = new RoTypesRepository();

export default roTypesRepository;
