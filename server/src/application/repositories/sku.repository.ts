
/**
 * Sku Repository
 * Data access layer for sku operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { SkuMaster, Prisma } from '@prisma/client';
import { SkuStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/sku-search.json';
const FALLBACK_SEARCH_FIELDS = ['name', 'description'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['name', 'description']);

export type SkuListFilter = {
  search?: string;
  status?: SkuStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.SkuMasterOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  default_recipe_id: 'defaultRecipeId',

  defaultRecipeId: 'defaultRecipeId',


  description: 'description',


  image_id1: 'imageId1',

  imageId1: 'imageId1',


  image_id2: 'imageId2',

  imageId2: 'imageId2',


  image_id3: 'imageId3',

  imageId3: 'imageId3',


  sku_type: 'skuType',

  skuType: 'skuType',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.SkuMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): SkuStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in SkuStatus ? (normalized as SkuStatus) : undefined;
}

const SKU_READ_INCLUDE = {
  defaultRecipe: true,
  image1: {
    select: {
      id: true,
      image: true,
      status: true,
    },
  },
  image2: {
    select: {
      id: true,
      image: true,
      status: true,
    },
  },
  image3: {
    select: {
      id: true,
      image: true,
      status: true,
    },
  },
  recipes: {
    where: { deletedAt: null },
    select: {
      id: true,
      version: true,
      recipeName: true,
      recipePreparation: true,
      status: true,
    },
    orderBy: { id: 'asc' as const },
  },
};

/** Repository for sku CRUD queries */
export class SkuMasterRepository extends BaseRepository<SkuMaster> {
  /** Initialize repository against the skuMaster Prisma model */
  constructor() {
    super('skuMaster');
  }

  private async buildListWhere(filter?: SkuListFilter): Promise<Prisma.SkuMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.SkuMasterWhereInput>({})
      : withApprovedOnly<Prisma.SkuMasterWhereInput>({});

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

  async findById(id: number | string): Promise<SkuMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.skuMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: SkuStatus.ACTIVE,
        }),

        include: SKU_READ_INCLUDE,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding sku by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<SkuMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.skuMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),

        include: SKU_READ_INCLUDE,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding sku by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<SkuMaster | null> {
    try {
      return await prisma.skuMaster.findUnique({
        where: { id },
        include: SKU_READ_INCLUDE,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding sku by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: SkuListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.skuMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

          include: SKU_READ_INCLUDE,

        }),
        prisma.skuMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding sku records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: SkuListFilter): Promise<SkuMaster[]> {
    try {
      return await prisma.skuMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

        include: SKU_READ_INCLUDE,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding sku records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<SkuListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: SkuStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create sku
   */
  async create(data: Prisma.SkuMasterCreateInput): Promise<SkuMaster> {
    try {
      return await prisma.skuMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating sku:');
      throw error;
    }
  }

  /**
   * Update sku
   */
  async update(id: number, data: Prisma.SkuMasterUpdateInput): Promise<SkuMaster> {
    try {
      return await prisma.skuMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating sku:');
      throw error;
    }
  }

  /**
   * Soft delete sku by setting deleted_at
   */
  async softDeleteSku(id: number): Promise<SkuMaster> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.SkuMasterWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.skuMaster.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if sku name exists:');
      throw error;
    }
  }

  /**
   * Find sku by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<SkuMaster | null> {
    try {
      return await prisma.skuMaster.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding sku by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const skuRepository = new SkuMasterRepository();

export default skuRepository;
