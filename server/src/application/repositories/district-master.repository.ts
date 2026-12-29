
/**
 * District Repository
 * Data access layer for district operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { DistrictMaster, Prisma } from '@prisma/client';
import { DistrictStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/district-master-search.json';
const FALLBACK_SEARCH_FIELDS = ['districtName'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['districtName']);

export type DistrictListFilter = {
  search?: string;
  status?: DistrictStatus | string;
  stateId?: number;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.DistrictMasterOrderByWithRelationInput> = {
  id: 'id',

  district_name: 'districtName',

  districtName: 'districtName',


  state_id: 'stateId',

  stateId: 'stateId',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.DistrictMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { districtName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): DistrictStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in DistrictStatus ? (normalized as DistrictStatus) : undefined;
}

/** Repository for district CRUD queries */
export class DistrictMasterRepository extends BaseRepository<DistrictMaster> {
  /** Initialize repository against the districtMaster Prisma model */
  constructor() {
    super('districtMaster');
  }

  private async buildListWhere(filter?: DistrictListFilter): Promise<Prisma.DistrictMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.DistrictMasterWhereInput>({})
      : withApprovedOnly<Prisma.DistrictMasterWhereInput>({});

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

    if (filter?.stateId !== undefined) {
      where.stateId = filter.stateId;
    }

    return where;
  }

  /**
   * Find active district by ID
   */
  async findById(id: number | string): Promise<DistrictMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.districtMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: DistrictStatus.ACTIVE,
        }),
        include: { state: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding district by ID:');
      throw error;
    }
  }

  /**
   * Find district by ID including inactive status
   */
  async findByIdIncludingInactive(id: number | string): Promise<DistrictMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.districtMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),
        include: { state: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding district by ID including inactive:');
      throw error;
    }
  }

  /**
   * Find district by ID without soft-delete or approval filters
   */
  async findByIdUnscoped(id: number): Promise<DistrictMaster | null> {
    try {
      return await prisma.districtMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding district by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find district by name and state for import upsert
   */
  async findByNameAndStateId(
    districtName: string,
    stateId: number
  ): Promise<DistrictMaster | null> {
    return prisma.districtMaster.findFirst({
      where: {
        districtName,
        stateId,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      },
      orderBy: { deletedAt: 'asc' },
    });
  }

  /**
   * Find districts by name across states
   */
  async findByName(districtName: string): Promise<DistrictMaster[]> {
    return prisma.districtMaster.findMany({
      where: {
        districtName,
        deletedAt: null,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      },
      orderBy: { id: 'asc' },
    });
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: DistrictListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.districtMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          include: { state: true },
        }),
        prisma.districtMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding district records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: DistrictListFilter): Promise<DistrictMaster[]> {
    try {
      return await prisma.districtMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,
        include: { state: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding district records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<DistrictListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: DistrictStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create district
   */
  async create(data: Prisma.DistrictMasterCreateInput): Promise<DistrictMaster> {
    try {
      return await prisma.districtMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating district:');
      throw error;
    }
  }

  /**
   * Update district
   */
  async update(id: number, data: Prisma.DistrictMasterUpdateInput): Promise<DistrictMaster> {
    try {
      return await prisma.districtMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating district:');
      throw error;
    }
  }

  /**
   * Soft delete district by setting deleted_at
   */
  async softDeleteDistrict(id: number): Promise<DistrictMaster> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const districtRepository = new DistrictMasterRepository();

export default districtRepository;
