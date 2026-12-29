
/**
 * CafeRecipe Repository
 * Data access layer for cafeRecipe operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { CafeRecipe, Prisma } from '@prisma/client';
import { CafeRecipeStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/cafeRecipe-search.json';
const FALLBACK_SEARCH_FIELDS = ['recipeName', 'recipeId', 'skuName', 'details', 'preparationSteps', 'ingredientName', 'unit', 'complianceCertificate', 'versionNo'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['recipeName', 'recipeId', 'skuName', 'details', 'preparationSteps', 'ingredientName', 'unit', 'complianceCertificate', 'versionNo']);

export type CafeRecipeListFilter = {
  search?: string;
  status?: CafeRecipeStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.CafeRecipeOrderByWithRelationInput> = {
  id: 'id',

  recipe_name: 'recipeName',

  recipeName: 'recipeName',


  recipe_id: 'recipeId',

  recipeId: 'recipeId',


  sku_name: 'skuName',

  skuName: 'skuName',


  details: 'details',


  preparation_steps: 'preparationSteps',

  preparationSteps: 'preparationSteps',


  ingredient_name: 'ingredientName',

  ingredientName: 'ingredientName',


  quantity: 'quantity',


  unit: 'unit',


  compliance_certificate: 'complianceCertificate',

  complianceCertificate: 'complianceCertificate',


  version_no: 'versionNo',

  versionNo: 'versionNo',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.CafeRecipeOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { recipeName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): CafeRecipeStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in CafeRecipeStatus ? (normalized as CafeRecipeStatus) : undefined;
}

/** Repository for cafeRecipe CRUD queries */
export class CafeRecipeRepository extends BaseRepository<CafeRecipe> {
  /** Initialize repository against the cafeRecipe Prisma model */
  constructor() {
    super('cafeRecipe');
  }

  private async buildListWhere(filter?: CafeRecipeListFilter): Promise<Prisma.CafeRecipeWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.CafeRecipeWhereInput>({})
      : withApprovedOnly<Prisma.CafeRecipeWhereInput>({});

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

  async findById(id: number | string): Promise<CafeRecipe | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.cafeRecipe.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: CafeRecipeStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding cafeRecipe by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<CafeRecipe | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.cafeRecipe.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding cafeRecipe by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<CafeRecipe | null> {
    try {
      return await prisma.cafeRecipe.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding cafeRecipe by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: CafeRecipeListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.cafeRecipe.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.cafeRecipe.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding cafeRecipe records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: CafeRecipeListFilter): Promise<CafeRecipe[]> {
    try {
      return await prisma.cafeRecipe.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding cafeRecipe records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<CafeRecipeListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: CafeRecipeStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create cafeRecipe
   */
  async create(data: Prisma.CafeRecipeCreateInput): Promise<CafeRecipe> {
    try {
      return await prisma.cafeRecipe.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating cafeRecipe:');
      throw error;
    }
  }

  /**
   * Update cafeRecipe
   */
  async update(id: number, data: Prisma.CafeRecipeUpdateInput): Promise<CafeRecipe> {
    try {
      return await prisma.cafeRecipe.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating cafeRecipe:');
      throw error;
    }
  }

  /**
   * Soft delete cafeRecipe by setting deleted_at
   */
  async softDeleteCafeRecipe(id: number): Promise<CafeRecipe> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const cafeRecipeRepository = new CafeRecipeRepository();

export default cafeRecipeRepository;
