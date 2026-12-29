
/**
 * Recipe Repository
 * Data access layer for recipe operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { RecipeMaster, Prisma } from '@prisma/client';
import { RecipeStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/recipe-search.json';
const FALLBACK_SEARCH_FIELDS = ['version', 'recipeName'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['version', 'recipeName']);

export type RecipeListFilter = {
  search?: string;
  status?: RecipeStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.RecipeMasterOrderByWithRelationInput> = {
  id: 'id',

  version: 'version',


  recipe_name: 'recipeName',

  recipeName: 'recipeName',


  recipe_preparation: 'recipePreparation',

  recipePreparation: 'recipePreparation',


  sku_id: 'skuId',

  skuId: 'skuId',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.RecipeMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { version: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): RecipeStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in RecipeStatus ? (normalized as RecipeStatus) : undefined;
}

/** Repository for recipe CRUD queries */
export class RecipeMasterRepository extends BaseRepository<RecipeMaster> {
  /** Initialize repository against the recipeMaster Prisma model */
  constructor() {
    super('recipeMaster');
  }

  private async buildListWhere(filter?: RecipeListFilter): Promise<Prisma.RecipeMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.RecipeMasterWhereInput>({})
      : withApprovedOnly<Prisma.RecipeMasterWhereInput>({});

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

  async findById(id: number | string): Promise<RecipeMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.recipeMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: RecipeStatus.ACTIVE,
        }),

        include: { sku: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding recipe by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<RecipeMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.recipeMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),

        include: { sku: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding recipe by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<RecipeMaster | null> {
    try {
      return await prisma.recipeMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding recipe by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: RecipeListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.recipeMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

          include: { sku: true },

        }),
        prisma.recipeMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding recipe records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: RecipeListFilter): Promise<RecipeMaster[]> {
    try {
      return await prisma.recipeMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

        include: { sku: true },

      });
    } catch (error) {
      logger.error({ error }, 'Error finding recipe records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<RecipeListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: RecipeStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create recipe
   */
  async create(data: Prisma.RecipeMasterCreateInput): Promise<RecipeMaster> {
    try {
      return await prisma.recipeMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating recipe:');
      throw error;
    }
  }

  /**
   * Update recipe
   */
  async update(id: number, data: Prisma.RecipeMasterUpdateInput): Promise<RecipeMaster> {
    try {
      return await prisma.recipeMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating recipe:');
      throw error;
    }
  }

  /**
   * Soft delete recipe by setting deleted_at
   */
  async softDeleteRecipe(id: number): Promise<RecipeMaster> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const recipeRepository = new RecipeMasterRepository();

export default recipeRepository;
