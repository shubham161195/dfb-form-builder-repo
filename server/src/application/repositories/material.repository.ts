
/**
 * Material Repository
 * Data access layer for material operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { Material, Prisma } from '@prisma/client';
import { MaterialStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/material-search.json';
const FALLBACK_SEARCH_FIELDS = ['name'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['name']);

export type MaterialListFilter = {
  search?: string;
  status?: MaterialStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.MaterialOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  image_id: 'imageId',

  imageId: 'imageId',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.MaterialOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): MaterialStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in MaterialStatus ? (normalized as MaterialStatus) : undefined;
}

/** Repository for material CRUD queries */
export class MaterialRepository extends BaseRepository<Material> {
  /** Initialize repository against the material Prisma model */
  constructor() {
    super('material');
  }

  private async buildListWhere(filter?: MaterialListFilter): Promise<Prisma.MaterialWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.MaterialWhereInput>({})
      : withApprovedOnly<Prisma.MaterialWhereInput>({});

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

  async findById(id: number | string): Promise<Material | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.material.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: MaterialStatus.ACTIVE,
        }),

        include: { image: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding material by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<Material | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.material.findFirst({
        where: withApprovedOnly({ id: recordId }),

        include: { image: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding material by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<Material | null> {
    try {
      return await prisma.material.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding material by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: MaterialListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.material.findMany({
          where,
          skip,
          take: limit,
          orderBy,

          include: { image: true },

        }),
        prisma.material.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding material records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: MaterialListFilter): Promise<Material[]> {
    try {
      return await prisma.material.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

        include: { image: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding material records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<MaterialListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: MaterialStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create material
   */
  async create(data: Prisma.MaterialCreateInput): Promise<Material> {
    try {
      return await prisma.material.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating material:');
      throw error;
    }
  }

  /**
   * Update material
   */
  async update(id: number, data: Prisma.MaterialUpdateInput): Promise<Material> {
    try {
      return await prisma.material.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating material:');
      throw error;
    }
  }

  /**
   * Soft delete material by setting deleted_at
   */
  async softDeleteMaterial(id: number): Promise<Material> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.MaterialWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.material.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if material name exists:');
      throw error;
    }
  }

  /**
   * Find material by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<Material | null> {
    try {
      return await prisma.material.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding material by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const materialRepository = new MaterialRepository();

export default materialRepository;
