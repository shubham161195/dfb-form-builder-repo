
/**
 * DemoFormTesting Repository
 * Data access layer for demoFormTesting operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { DemoFormTesting, Prisma } from '@prisma/client';
import { DemoFormTestingStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/demoFormTesting-search.json';
const FALLBACK_SEARCH_FIELDS = ['name'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['name']);

export type DemoFormTestingListFilter = {
  search?: string;
  status?: DemoFormTestingStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.DemoFormTestingOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  multi_select: 'multiSelect',

  multiSelect: 'multiSelect',


  multi_images: 'multiImages',

  multiImages: 'multiImages',


  menu_items: 'menuItems',

  menuItems: 'menuItems',


  state_id: 'stateId',

  stateId: 'stateId',


  district_id: 'districtId',

  districtId: 'districtId',

  country_id: 'countryId',

  countryId: 'countryId',

  external_state_id: 'externalStateId',

  externalStateId: 'externalStateId',

  city_id: 'cityId',

  cityId: 'cityId',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.DemoFormTestingOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): DemoFormTestingStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in DemoFormTestingStatus ? (normalized as DemoFormTestingStatus) : undefined;
}

/** Repository for demoFormTesting CRUD queries */
export class DemoFormTestingRepository extends BaseRepository<DemoFormTesting> {
  /** Initialize repository against the demoFormTesting Prisma model */
  constructor() {
    super('demoFormTesting');
  }

  private async buildListWhere(filter?: DemoFormTestingListFilter): Promise<Prisma.DemoFormTestingWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.DemoFormTestingWhereInput>({})
      : withApprovedOnly<Prisma.DemoFormTestingWhereInput>({});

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

  async findById(id: number | string): Promise<DemoFormTesting | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.demoFormTesting.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: DemoFormTestingStatus.ACTIVE,
        }),

        include: { state: true, district: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding demoFormTesting by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<DemoFormTesting | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.demoFormTesting.findFirst({
        where: withApprovedOnly({ id: recordId }),

        include: { state: true, district: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding demoFormTesting by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<DemoFormTesting | null> {
    try {
      return await prisma.demoFormTesting.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding demoFormTesting by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: DemoFormTestingListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.demoFormTesting.findMany({
          where,
          skip,
          take: limit,
          orderBy,

          include: { state: true, district: true },

        }),
        prisma.demoFormTesting.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding demoFormTesting records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: DemoFormTestingListFilter): Promise<DemoFormTesting[]> {
    try {
      return await prisma.demoFormTesting.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

        include: { state: true, district: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding demoFormTesting records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<DemoFormTestingListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: DemoFormTestingStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create demoFormTesting
   */
  async create(data: Prisma.DemoFormTestingCreateInput): Promise<DemoFormTesting> {
    try {
      return await prisma.demoFormTesting.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating demoFormTesting:');
      throw error;
    }
  }

  /**
   * Update demoFormTesting
   */
  async update(id: number, data: Prisma.DemoFormTestingUpdateInput): Promise<DemoFormTesting> {
    try {
      return await prisma.demoFormTesting.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating demoFormTesting:');
      throw error;
    }
  }

  /**
   * Soft delete demoFormTesting by setting deleted_at
   */
  async softDeleteDemoFormTesting(id: number): Promise<DemoFormTesting> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.DemoFormTestingWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.demoFormTesting.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if demoFormTesting name exists:');
      throw error;
    }
  }

  /**
   * Find demoFormTesting by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<DemoFormTesting | null> {
    try {
      return await prisma.demoFormTesting.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding demoFormTesting by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const demoFormTestingRepository = new DemoFormTestingRepository();

export default demoFormTestingRepository;
