
/**
 * RoOwnershipType Repository
 * Data access layer for ro_ownership-type operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { RoOwnershipType, Prisma } from '@prisma/client';
import { RoOwnershipTypeStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/ro-ownership-type-search.json';
const FALLBACK_SEARCH_FIELDS = ['name'] as const;
const SEARCH_FIELD_ALLOWLIST = ['name'] as const;

export type RoOwnershipTypeListFilter = {
  search?: string;
  status?: RoOwnershipTypeStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.RoOwnershipTypeOrderByWithRelationInput> = {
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
): Prisma.RoOwnershipTypeOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): RoOwnershipTypeStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in RoOwnershipTypeStatus ? (normalized as RoOwnershipTypeStatus) : undefined;
}

/** Repository for ro_ownership-type CRUD queries */
export class RoOwnershipTypeRepository extends BaseRepository<RoOwnershipType> {
  /** Initialize repository against the roOwnershipType Prisma model */
  constructor() {
    super('roOwnershipType');
  }

  private async buildListWhere(filter?: RoOwnershipTypeListFilter): Promise<Prisma.RoOwnershipTypeWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.RoOwnershipTypeWhereInput>({})
      : withApprovedOnly<Prisma.RoOwnershipTypeWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.RoOwnershipTypeWhereInput>({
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

  async findById(id: number | string): Promise<RoOwnershipType | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.roOwnershipType.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: RoOwnershipTypeStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_ownership-type by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<RoOwnershipType | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.roOwnershipType.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_ownership-type by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<RoOwnershipType | null> {
    try {
      return await prisma.roOwnershipType.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_ownership-type by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: RoOwnershipTypeListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.roOwnershipType.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.roOwnershipType.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding ro_ownership-type records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: RoOwnershipTypeListFilter): Promise<RoOwnershipType[]> {
    try {
      return await prisma.roOwnershipType.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_ownership-type records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<RoOwnershipTypeListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: RoOwnershipTypeStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create ro_ownership-type
   */
  async create(data: Prisma.RoOwnershipTypeCreateInput): Promise<RoOwnershipType> {
    try {
      return await prisma.roOwnershipType.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating ro_ownership-type:');
      throw error;
    }
  }

  /**
   * Update ro_ownership-type
   */
  async update(id: number, data: Prisma.RoOwnershipTypeUpdateInput): Promise<RoOwnershipType> {
    try {
      return await prisma.roOwnershipType.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating ro_ownership-type:');
      throw error;
    }
  }

  /**
   * Soft delete ro_ownership-type by setting deleted_at
   */
  async softDeleteRoOwnershipType(id: number): Promise<RoOwnershipType> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.RoOwnershipTypeWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.roOwnershipType.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if ro_ownership-type name exists:');
      throw error;
    }
  }

  /**
   * Find ro_ownership-type by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<RoOwnershipType | null> {
    try {
      return await prisma.roOwnershipType.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding ro_ownership-type by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const roOwnershipTypeRepository = new RoOwnershipTypeRepository();

export default roOwnershipTypeRepository;
