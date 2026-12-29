
/**
 * MenuCard Repository
 * Data access layer for menu-card operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { MenuCardMaster, Prisma } from '@prisma/client';
import { MenuCardStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/menu-card-search.json';
const FALLBACK_SEARCH_FIELDS = ['name'] as const;
const SEARCH_FIELD_ALLOWLIST = ['name'] as const;

export type MenuCardListFilter = {
  search?: string;
  status?: MenuCardStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.MenuCardMasterOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  menu_card: 'menuCard',

  menuCard: 'menuCard',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.MenuCardMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): MenuCardStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in MenuCardStatus ? (normalized as MenuCardStatus) : undefined;
}

/** Repository for menu-card CRUD queries */
export class MenuCardMasterRepository extends BaseRepository<MenuCardMaster> {
  /** Initialize repository against the menuCardMaster Prisma model */
  constructor() {
    super('menuCardMaster');
  }

  private async buildListWhere(filter?: MenuCardListFilter): Promise<Prisma.MenuCardMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.MenuCardMasterWhereInput>({})
      : withApprovedOnly<Prisma.MenuCardMasterWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.MenuCardMasterWhereInput>({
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

  async findById(id: number | string): Promise<MenuCardMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.menuCardMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: MenuCardStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding menu-card by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<MenuCardMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.menuCardMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding menu-card by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<MenuCardMaster | null> {
    try {
      return await prisma.menuCardMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding menu-card by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: MenuCardListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.menuCardMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.menuCardMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding menu-card records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: MenuCardListFilter): Promise<MenuCardMaster[]> {
    try {
      return await prisma.menuCardMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding menu-card records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<MenuCardListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: MenuCardStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create menu-card
   */
  async create(data: Prisma.MenuCardMasterCreateInput): Promise<MenuCardMaster> {
    try {
      return await prisma.menuCardMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating menu-card:');
      throw error;
    }
  }

  /**
   * Update menu-card
   */
  async update(id: number, data: Prisma.MenuCardMasterUpdateInput): Promise<MenuCardMaster> {
    try {
      return await prisma.menuCardMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating menu-card:');
      throw error;
    }
  }

  /**
   * Soft delete menu-card by setting deleted_at
   */
  async softDeleteMenuCard(id: number): Promise<MenuCardMaster> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.MenuCardMasterWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.menuCardMaster.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if menu-card name exists:');
      throw error;
    }
  }

  /**
   * Find menu-card by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<MenuCardMaster | null> {
    try {
      return await prisma.menuCardMaster.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding menu-card by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const menuCardRepository = new MenuCardMasterRepository();

export default menuCardRepository;
