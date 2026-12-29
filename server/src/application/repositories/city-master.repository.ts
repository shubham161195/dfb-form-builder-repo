
/**
 * City Repository
 * Data access layer for city operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { CityMaster, Prisma } from '@prisma/client';
import { CityStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/city-master-search.json';
const FALLBACK_SEARCH_FIELDS = ['name'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['name']);

export type CityListFilter = {
  search?: string;
  status?: CityStatus | string;
  districtId?: number;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.CityMasterOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  district_id: 'districtId',

  districtId: 'districtId',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.CityMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): CityStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in CityStatus ? (normalized as CityStatus) : undefined;
}

/** Repository for city CRUD queries */
export class CityMasterRepository extends BaseRepository<CityMaster> {
  /** Initialize repository against the cityMaster Prisma model */
  constructor() {
    super('cityMaster');
  }

  private async buildListWhere(filter?: CityListFilter): Promise<Prisma.CityMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.CityMasterWhereInput>({})
      : withApprovedOnly<Prisma.CityMasterWhereInput>({});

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

    if (filter?.districtId !== undefined) {
      where.districtId = filter.districtId;
    }

    return where;
  }

  /**
   * Find active city by ID
   */
  async findById(id: number | string): Promise<CityMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.cityMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: CityStatus.ACTIVE,
        }),

        include: { district: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding city by ID:');
      throw error;
    }
  }

  /**
   * Find city by ID including inactive status
   */
  async findByIdIncludingInactive(id: number | string): Promise<CityMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.cityMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),

        include: { district: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding city by ID including inactive:');
      throw error;
    }
  }

  /**
   * Find city by ID without soft-delete or approval filters
   */
  async findByIdUnscoped(id: number): Promise<CityMaster | null> {
    try {
      return await prisma.cityMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding city by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find city by name and district for import upsert
   */
  async findByNameAndDistrictId(name: string, districtId: number): Promise<CityMaster | null> {
    return prisma.cityMaster.findFirst({
      where: {
        name,
        districtId,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      },
      orderBy: { deletedAt: 'asc' },
    });
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: CityListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.cityMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

          include: { district: true },

        }),
        prisma.cityMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding city records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: CityListFilter): Promise<CityMaster[]> {
    try {
      return await prisma.cityMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

        include: { district: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding city records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<CityListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: CityStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create city
   */
  async create(data: Prisma.CityMasterCreateInput): Promise<CityMaster> {
    try {
      return await prisma.cityMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating city:');
      throw error;
    }
  }

  /**
   * Update city
   */
  async update(id: number, data: Prisma.CityMasterUpdateInput): Promise<CityMaster> {
    try {
      return await prisma.cityMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating city:');
      throw error;
    }
  }

  /**
   * Soft delete city by setting deleted_at
   */
  async softDeleteCity(id: number): Promise<CityMaster> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.CityMasterWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.cityMaster.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if city name exists:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const cityMasterRepository = new CityMasterRepository();

export default cityMasterRepository;
