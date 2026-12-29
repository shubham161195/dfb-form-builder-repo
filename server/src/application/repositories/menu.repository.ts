/**
 * Menu Repository
 * Data access layer for navigation menu hierarchy and RBAC lookups.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { Menu, Prisma } from '@prisma/client';
import { logger } from '@config/logger';
import { withNotDeleted } from './soft-delete.helper';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { RecordApprovalStatus } from '@application/constants';
import { withTransaction } from '@helpers/db-transaction.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/menu-search.json';
const FALLBACK_SEARCH_FIELDS = ['name', 'route'] as const;
const SEARCH_FIELD_ALLOWLIST = ['name', 'route'] as const;

export type MenuListFilter = {
  search?: string;
  isActive?: boolean;
  parentId?: number | null;
  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

type MenuWithParent = Menu & { parent?: Menu | null };

/** Repository for menu CRUD, hierarchy, and permission-aware queries */
export class MenuRepository extends BaseRepository<Menu> {
  /** Initialize repository against the menu Prisma model */
  constructor() {
    super('menu');
  }

  private async buildListWhere(filter?: MenuListFilter): Promise<Prisma.MenuWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.MenuWhereInput>({})
      : withApprovedOnly<Prisma.MenuWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.MenuWhereInput>({
        configKey: SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_SEARCH_FIELDS,
        allowlist: SEARCH_FIELD_ALLOWLIST,
        search: filter.search,
      });
    }

    if (filter?.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    if (filter?.parentId !== undefined) {
      where.parentId = filter.parentId;
    }

    return where;
  }

  private buildListOrderBy(filter?: MenuListFilter): Prisma.MenuOrderByWithRelationInput {
    const sortOrder = (
      filter?.sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc'
    ) as Prisma.SortOrder;
    const sortField =
      filter?.sortBy === 'sort_order' ? 'sortOrder' : (filter?.sortBy ?? 'sortOrder');

    return { [sortField]: sortOrder } as Prisma.MenuOrderByWithRelationInput;
  }

  /**
   * Find menu by ID
   *
   * @param id
   * @param options
   *
   * @returns menu record or null if not found
   */
  async findById(id: number | string, options?: any): Promise<Menu | null> {
    try {
      const menu = await prisma.menu.findFirst({
        where: withApprovedOnly({
          id: typeof id === 'string' ? parseInt(id) : id,
          isActive: true,
        }),
        ...(options?.select ? { select: options.select } : {}),
        ...(options?.include ? { include: options.include } : {}),
      });
      return menu;
    } catch (error) {
      logger.error({ error }, 'Error finding menu by ID:');
      throw error;
    }
  }

  /**
   * Find menu by ID including inactive but approved menus.
   *
   * @param id
   *
   * @returns menu record or null if not found
   */
  async findByIdIncludingInactive(id: number): Promise<Menu | null> {
    try {
      return await prisma.menu.findFirst({
        where: withApprovedOnly({ id }),
      });
    } catch (error) {
      logger.error({ error }, 'Error finding menu by ID including inactive:');
      throw error;
    }
  }

  /**
   * Find menu by ID without soft-delete or approval filters.
   *
   * @param id
   *
   * @returns menu record or null if not found
   */
  async findByIdUnscoped(id: number): Promise<Menu | null> {
    try {
      return await prisma.menu.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding menu by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find root menus (no parent)
   */
  async findRootMenus(isActive?: boolean) {
    try {
      const where = withApprovedOnly<Prisma.MenuWhereInput>({ parentId: null });

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      const childWhere = withApprovedOnly<Prisma.MenuWhereInput>(
        isActive !== undefined ? { isActive } : {}
      );

      return await prisma.menu.findMany({
        where,
        include: {
          children: {
            where: childWhere,
            include: {
              children: {
                where: childWhere,
              },
              rolePermissions: true,
            },
          },
          rolePermissions: true,
        },
        orderBy: { sortOrder: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding root menus:');
      throw error;
    }
  }

  /**
   * Find menu with children hierarchy
   */
  async findWithHierarchy(id: number) {
    try {
      const menu = await prisma.menu.findFirst({
        where: withApprovedOnly({ id, isActive: true }),
        include: {
          parent: true,
          children: {
            where: withApprovedOnly({ isActive: true }),
            include: {
              children: {
                where: withApprovedOnly({ isActive: true }),
              },
            },
          },
          rolePermissions: {
            include: {
              role: true,
            },
          },
        },
      });
      return menu;
    } catch (error) {
      logger.error({ error }, 'Error finding menu with hierarchy:');
      throw error;
    }
  }

  /**
   * Find menu by route
   */
  async findByRoute(route: string) {
    try {
      return await prisma.menu.findFirst({
        where: withApprovedOnly({ route, isActive: true }),
        include: {
          parent: true,
          rolePermissions: true,
        },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding menu by route:');
      throw error;
    }
  }

  /**
   * Find menu by route for import upsert, including soft-deleted rows.
   *
   * @param route
   *
   * @returns menu record or null if not found
   */
  async findByRouteForImport(route: string): Promise<Menu | null> {
    return prisma.menu.findFirst({
      where: {
        route,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      },
      orderBy: { deletedAt: 'asc' },
    });
  }

  /**
   * Get menu tree (hierarchical structure)
   */
  async getMenuTree(isActive: boolean = true) {
    try {
      const activeFilter = withApprovedOnly({ isActive });
      const rootMenus = await prisma.menu.findMany({
        where: withApprovedOnly({
          parentId: null,
          isActive,
        }),
        include: {
          children: {
            where: activeFilter,
            include: {
              children: {
                where: activeFilter,
              },
            },
          },
        },
        orderBy: { sortOrder: 'asc' },
      });

      return rootMenus;
    } catch (error) {
      logger.error({ error }, 'Error getting menu tree:');
      throw error;
    }
  }

  /**
   * Get user accessible menus based on role
   */
  async getUserAccessibleMenus(roleId: number) {
    try {
      const permissions = await prisma.roleMenuPermission.findMany({
        where: { roleId, menu: withApprovedOnly({ isActive: true }) },
        include: {
          menu: {
            include: {
              parent: true,
              children: true,
            },
          },
        },
      });

      // Map permissions with can_view
      return permissions.filter((p) => p.canView).map((p) => p.menu);
    } catch (error) {
      logger.error({ error }, 'Error getting user accessible menus:');
      throw error;
    }
  }

  /**
   * Create menu
   */
  async create(data: Prisma.MenuCreateInput): Promise<Menu> {
    try {
      return await prisma.menu.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating menu:');
      throw error;
    }
  }

  /**
   * Update menu
   */
  async update(id: number, data: Prisma.MenuUpdateInput): Promise<Menu> {
    try {
      return await prisma.menu.update({
        where: { id },
        data,
      });
    } catch (error) {
      logger.error({ error }, 'Error updating menu:');
      throw error;
    }
  }

  /**
   * Deactivate menu
   */
  async deactivate(id: number): Promise<Menu> {
    try {
      return await prisma.menu.update({
        where: { id },
        data: { isActive: false },
      });
    } catch (error) {
      logger.error({ error }, 'Error deactivating menu:');
      throw error;
    }
  }

  /**
   * Reorder menus
   */
  async reorderMenus(menuIds: number[]): Promise<void> {
    try {
      await Promise.all(
        menuIds.map((id, index) =>
          prisma.menu.update({
            where: { id },
            data: { sortOrder: index },
          })
        )
      );
    } catch (error) {
      logger.error({ error }, 'Error reordering menus:');
      throw error;
    }
  }

  /**
   * Count total menus
   */
  async countTotal(isActive?: boolean): Promise<number> {
    try {
      const where = withApprovedOnly<Prisma.MenuWhereInput>({});
      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      return await prisma.menu.count({ where });
    } catch (error) {
      logger.error({ error }, 'Error counting menus:');
      throw error;
    }
  }

  /**
   * Find all active menus ordered by sort order
   */
  async findAllActive() {
    try {
      return await prisma.menu.findMany({
        where: withApprovedOnly({ isActive: true }),
        orderBy: { sortOrder: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding active menus:');
      throw error;
    }
  }

  /**
   * Find direct child menus for a parent menu
   */
  async findChildren(parentId: number) {
    try {
      return await prisma.menu.findMany({
        where: withApprovedOnly({ parentId, isActive: true }),
        orderBy: { sortOrder: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding menu children:');
      throw error;
    }
  }

  /**
   * Find menus with pagination, search, and parent filters
   */
  async paginate(page: number = 1, limit: number = 10, filter?: MenuListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = this.buildListOrderBy(filter);

      const [data, total] = await Promise.all([
        prisma.menu.findMany({
          where,
          skip,
          take: limit,
          include: { parent: true },
          orderBy,
        }),
        prisma.menu.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding menus with pagination:');
      throw error;
    }
  }

  /**
   * Find all menus matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: MenuListFilter): Promise<MenuWithParent[]> {
    try {
      return await prisma.menu.findMany({
        where: await this.buildListWhere(filter),
        include: { parent: true },
        orderBy: this.buildListOrderBy(filter),
        take: 10_000,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding menus for export:');
      throw error;
    }
  }

  /**
   * Check whether a menu route already exists
   */
  async routeExists(route: string, excludeMenuId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.MenuWhereInput>({
        route,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });
      if (excludeMenuId) {
        where.id = { not: excludeMenuId };
      }
      const menu = await prisma.menu.findFirst({ where });
      return menu !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if menu route exists:');
      throw error;
    }
  }

  /**
   * Check whether a menu name already exists among non-deleted menus
   */
  async nameExists(name: string, excludeMenuId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.MenuWhereInput>({ name });
      if (excludeMenuId) {
        where.id = { not: excludeMenuId };
      }
      const menu = await prisma.menu.findFirst({ where });
      return menu !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if menu name exists:');
      throw error;
    }
  }

  /**
   * Bulk update menu sort order values
   */
  async updateSortOrder(menuOrders: { id: number; sort_order: number }[]): Promise<boolean> {
    try {
      await withTransaction(
        {
          module: 'menu',
          action: 'MENU_UPDATE_SORT_ORDER',
          entityType: 'MENU',
          data: { menuCount: menuOrders.length },
        },
        async (tx) => {
          for (const item of menuOrders) {
            await tx.menu.update({
              where: { id: item.id },
              data: { sortOrder: item.sort_order },
            });
          }
        }
      );
      return true;
    } catch (error) {
      logger.error({ error }, 'Error updating menu sort order:');
      throw error;
    }
  }

  /**
   * Soft delete a menu by setting deleted_at
   */
  async softDeleteMenu(id: number): Promise<Menu> {
    return super.softDelete(id);
  }
}

/**
 * Singleton repository instance used across the application.
 */
const menuRepository = new MenuRepository();

export default menuRepository;
