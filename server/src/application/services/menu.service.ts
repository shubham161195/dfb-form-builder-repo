import { formatDate } from '@application/helpers/date.helper';
import { UserRole, ApprovalEntityType, MenuRoute, RecordApprovalStatus } from '@application/constants';
import { CacheKeys } from '@constants/cache.constants';
import { logger } from '@config/logger';
import { Menu } from '@prisma/client';
import menuRepository from '@repositories/menu.repository';
import roleRepository from '@repositories/role.repository';
import roleMenuPermissionRepository from '@repositories/role-menu-permission.repository';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import {
  approveEntityApprovalRequest,
  rejectEntityApprovalRequest,
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
  submitEntityDeleteApproval,
} from '@application/helpers/approval.helper';
import {
  buildMenuListCacheKey,
  getMenuCache,
  invalidateMenuCache,
  setMenuCache,
} from '@application/helpers/menu-cache.helper';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toMenuIsActive } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  MENU_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { MenuListFilter } from '@repositories/menu.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const MENU_IMPORT_COLUMNS = [
  { key: 'name', sample: 'Reports' },
  { key: 'route', sample: '/admin/reports' },
  { key: 'parent_route', sample: '/#' },
  { key: 'icon', sample: 'chart' },
  { key: 'sort_order', sample: '10' },
  { key: 'is_active', sample: 'true' },
];

interface MenuQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  parentId?: number | null;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  skipCache?: boolean;
  includeApproval?: boolean;
}

interface MenuTreeNode {
  id: number;
  name: string;
  route: string;
  parent_id: number | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: number;
  updated_at: number;
  children?: MenuTreeNode[];
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type MenuCreatePayload = {
  name: string;
  route: string;
  parent_id?: number | null;
  icon?: string | null;
  sort_order?: number;
  is_active?: boolean;
};

type MenuUpdatePayload = Partial<MenuCreatePayload>;

export interface MenuListResult {
  data: Menu[];
  pagination: PaginatedResult<Menu>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type MenuMutationResult = ApprovalMutationResult<Menu>;

export type MenuExportOptions = MenuListFilter;

export interface MenuExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}

function toMenuTreeNode(menu: Menu & { children?: Menu[] }): MenuTreeNode {
  return {
    id: menu.id,
    name: menu.name,
    route: menu.route,
    parent_id: menu.parentId,
    icon: menu.icon,
    sort_order: menu.sortOrder,
    is_active: menu.isActive,
    created_at: menu.createdAt,
    updated_at: menu.updatedAt,
    children: menu.children?.map(toMenuTreeNode),
  };
}

/**
 * Menu Service
 * Business logic for menu CRUD, hierarchy, approval workflow, and import/export
 */
class MenuService {
  private async refreshMenuCache(): Promise<void> {
    try {
      await invalidateMenuCache();
    } catch (error) {
      logger.warn({ error }, 'Failed to invalidate menu cache');
    }
  }

  private buildCreatePayload(data: MenuCreatePayload): Record<string, unknown> {
    return {
      name: data.name,
      route: data.route,
      parentId: data.parent_id ?? null,
      icon: data.icon ?? null,
      sortOrder: data.sort_order ?? 0,
      isActive: data.is_active ?? true,
    };
  }

  private buildUpdatePayload(data: MenuUpdatePayload): Record<string, unknown> {
    return {
      name: data.name,
      route: data.route,
      parentId: data.parent_id,
      icon: data.icon,
      sortOrder: data.sort_order,
      isActive: data.is_active,
    };
  }

  private menuToSnapshot(menu: Menu): Record<string, unknown> {
    return {
      name: menu.name,
      route: menu.route,
      parentId: menu.parentId,
      icon: menu.icon,
      sortOrder: menu.sortOrder,
      isActive: menu.isActive,
    };
  }

  private async loadMenu(entityId: number): Promise<Menu> {
    const menu = await menuRepository.findByIdUnscoped(entityId);
    if (!menu) {
      throw new Error(`Menu ${entityId} not found after approval`);
    }
    return menu;
  }

  private async validateParent(parentId: number | null | undefined, menuId?: number): Promise<void> {
    if (parentId === undefined || parentId === null) {
      return;
    }

    if (menuId !== undefined && parentId === menuId) {
      throw new Error('Menu cannot be its own parent');
    }

    const parent = await menuRepository.findById(parentId);
    if (!parent) {
      throw new Error(`Parent menu with id ${parentId} not found`);
    }

    if (menuId !== undefined) {
      const descendants = await this.getAllDescendantIds(menuId);
      if (descendants.includes(parentId)) {
        throw new Error('Cannot set a descendant as parent (circular reference)');
      }
    }
  }

  /**
   * Method to create a new menu via the approval workflow.
   *
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result with the menu record
   */
  async create(data: MenuCreatePayload, actor: ApprovalActor): Promise<MenuMutationResult> {
    try {
      await this.validateParent(data.parent_id ?? null);

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.MENU,
          menuRoute: MenuRoute.MENUS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadMenu(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshMenuCache();
        logger.info(`Menu created: ${mutationResult.data.name} (${mutationResult.data.route})`);
      } else {
        logger.info(`Menu create submitted for approval: ${data.route} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating menu:');
      throw error;
    }
  }

  /**
   * Method to retrieve paginated menus with optional filters and approval metadata.
   *
   * @param options
   *
   * @returns paginated menu list with pending approval data
   */
  async findAll(options: MenuQueryOptions = {}): Promise<MenuListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        isActive,
        parentId,
        sortBy = 'sort_order',
        sortOrder = 'ASC',
        includeApproval = true,
        skipCache = false,
      } = options;

      const listCacheKey = CacheKeys.menuList(
        buildMenuListCacheKey({ page, limit, search, isActive, parentId, sortBy, sortOrder })
      );

      if (!skipCache) {
        const cached = await getMenuCache<{
          data: Menu[];
          pagination: PaginatedResult<Menu>['pagination'];
        }>(listCacheKey);

        if (cached && !includeApproval) {
          const entityIds = cached.data.map((menu) => menu.id);
          const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
            ApprovalEntityType.MENU,
            MenuRoute.MENUS,
            entityIds,
            includeApproval
          );

          return {
            data: cached.data,
            pendingByEntityId,
            pendingCreates,
            pagination: cached.pagination,
          };
        }
      }

      const { data, total } = await menuRepository.paginate(page, limit, {
        search,
        isActive,
        parentId,
        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((menu) => menu.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.MENU,
        MenuRoute.MENUS,
        entityIds,
        includeApproval
      );

      const pagination = buildPaginationMeta(page, limit, total);
      const result = {
        data,
        pendingByEntityId,
        pendingCreates,
        pagination,
      };

      await setMenuCache(listCacheKey, {
        data: includeApproval
          ? data.filter((menu) => menu.recordApprovalStatus === RecordApprovalStatus.APPROVED)
          : data,
        pagination,
      });

      return result;
    } catch (error) {
      logger.error({ error }, 'Error fetching menus:');
      throw error;
    }
  }

  /**
   * Method to retrieve a single menu by ID.
   *
   * @param id
   * @param skipCache
   *
   * @returns menu record or null if not found
   */
  async findById(id: number, skipCache = false): Promise<Menu | null> {
    try {
      const cacheKey = CacheKeys.menuById(id);

      if (!skipCache) {
        const cached = await getMenuCache<Menu>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const menu = await menuRepository.findById(id, {
        include: { parent: true },
      });
      if (menu) {
        await setMenuCache(cacheKey, menu);
      }

      return menu;
    } catch (error) {
      logger.error({ error }, `Error fetching menu with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve a single menu by route path.
   *
   * @param route
   * @param skipCache
   *
   * @returns menu record or null if not found
   */
  async findByRoute(route: string, skipCache = false): Promise<Menu | null> {
    try {
      const cacheKey = CacheKeys.menuByRoute(route);

      if (!skipCache) {
        const cached = await getMenuCache<Menu>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const menu = await menuRepository.findByRoute(route);
      if (menu) {
        await setMenuCache(cacheKey, menu);
      }

      return menu;
    } catch (error) {
      logger.error({ error }, `Error fetching menu with route ${route}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve the menu tree, optionally filtered by role permissions.
   *
   * @param activeOnly
   * @param roleName
   * @param skipCache
   *
   * @returns hierarchical menu tree nodes
   */
  async findMenuTree(
    activeOnly = true,
    roleName?: string,
    skipCache = false
  ): Promise<MenuTreeNode[]> {
    try {
      const cacheKey = CacheKeys.menuTree(activeOnly, roleName ?? 'anonymous');

      if (!skipCache) {
        const cached = await getMenuCache<MenuTreeNode[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const menus = await menuRepository.getMenuTree(activeOnly);
      const tree = menus.map(toMenuTreeNode);

      let result = tree;
      if (roleName) {
        const viewableMenuIds = await this.getViewableMenuIds(roleName);
        result = this.filterTreeByPermission(tree, viewableMenuIds);
      }

      await setMenuCache(cacheKey, result);
      return result;
    } catch (error) {
      logger.error({ error }, 'Error fetching menu tree:');
      throw error;
    }
  }

  private async getViewableMenuIds(roleName?: string): Promise<Set<number>> {
    if (!roleName) {
      return new Set();
    }

    const role = await roleRepository.findByName(roleName);
    if (!role) {
      return new Set();
    }

    const permissions = await roleMenuPermissionRepository.findByRoleId(role.id, {
      canView: true,
    });

    const viewableMenuIds = new Set(permissions.map((permission) => permission.menuId));
    if (roleName === UserRole.SUPER_ADMIN) {
      const rbacMenu = await menuRepository.findByRoute(MenuRoute.PERMISSIONS);
      if (rbacMenu) {
        viewableMenuIds.add(rbacMenu.id);
      }
    }

    return viewableMenuIds;
  }

  private filterTreeByPermission(
    nodes: MenuTreeNode[],
    viewableMenuIds: Set<number>
  ): MenuTreeNode[] {
    const result: MenuTreeNode[] = [];

    for (const node of nodes) {
      const children = node.children
        ? this.filterTreeByPermission(node.children, viewableMenuIds)
        : [];
      if (viewableMenuIds.has(node.id) || children.length > 0) {
        result.push({ ...node, children });
      }
    }

    return result;
  }

  /**
   * Method to retrieve direct child menus for a parent menu.
   *
   * @param parentId
   * @param skipCache
   *
   * @returns list of child menu records
   */
  async findChildren(parentId: number, skipCache = false): Promise<Menu[]> {
    try {
      const cacheKey = CacheKeys.menuChildren(parentId);

      if (!skipCache) {
        const cached = await getMenuCache<Menu[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const children = await menuRepository.findChildren(parentId);
      await setMenuCache(cacheKey, children);
      return children;
    } catch (error) {
      logger.error({ error }, `Error fetching children for menu ${parentId}:`);
      throw error;
    }
  }

  /**
   * Method to update an existing menu via the approval workflow.
   *
   * @param id
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result, or null if menu not found
   */
  async update(
    id: number,
    data: MenuUpdatePayload,
    actor: ApprovalActor
  ): Promise<MenuMutationResult | null> {
    try {
      const menu = await menuRepository.findByIdIncludingInactive(id);
      if (!menu) {
        return null;
      }

      if (data.parent_id !== undefined) {
        await this.validateParent(data.parent_id, id);
      }

      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.MENU,
          menuRoute: MenuRoute.MENUS,
          actor,
          entityId: id,
          entityVersion: BigInt(menu.updatedAt),
          previousData: this.menuToSnapshot(menu),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadMenu(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshMenuCache();
        logger.info(`Menu updated: ${mutationResult.data.name} (${mutationResult.data.route})`);
      } else {
        logger.info(`Menu update submitted for approval: ${menu.route} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating menu with id ${id}:`);
      throw error;
    }
  }

  private async getAllDescendantIds(menuId: number): Promise<number[]> {
    const descendants: number[] = [];
    const children = await menuRepository.findChildren(menuId);

    for (const child of children) {
      descendants.push(child.id);
      descendants.push(...(await this.getAllDescendantIds(child.id)));
    }

    return descendants;
  }

  /**
   * Method to soft-delete a menu via the approval workflow.
   *
   * @param id
   * @param actor
   *
   * @returns applied or pending mutation result, or null if menu not found
   */
  async delete(id: number, actor: ApprovalActor): Promise<MenuMutationResult | null> {
    try {
      const menu = await menuRepository.findByIdUnscoped(id);
      if (!menu) {
        return null;
      }
      if (menu.deletedAt != null) {
        throw new Error('Menu is already deleted');
      }

      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.MENU,
          menuRoute: MenuRoute.MENUS,
          actor,
          entityId: id,
          entityVersion: BigInt(menu.updatedAt),
          previousData: this.menuToSnapshot(menu),
        },
        (entityId) => this.loadMenu(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshMenuCache();
        logger.info(`Menu deleted (soft): ${menu.name} (${menu.route})`);
      } else {
        logger.info(`Menu delete submitted for approval: ${menu.route} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting menu with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all active menus.
   *
   * @param skipCache
   *
   * @returns list of active menu records
   */
  async findAllActive(skipCache = false): Promise<Menu[]> {
    try {
      const cacheKey = CacheKeys.menuActive();

      if (!skipCache) {
        const cached = await getMenuCache<Menu[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const menus = await menuRepository.findAllActive();
      await setMenuCache(cacheKey, menus);
      return menus;
    } catch (error) {
      logger.error({ error }, 'Error fetching active menus:');
      throw error;
    }
  }

  async listActive(options: MenuQueryOptions = {}): Promise<{
    data: MenuListResult['data'];
    pagination: MenuListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        parentId,
        sortBy = 'sort_order',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await menuRepository.paginate(page, limit, {
        search,
        isActive: true,
        parentId,
        sortBy,
        sortOrder,
        includePendingApproval: false,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error listing active menus:');
      throw error;
    }
  }

  /**
   * Method to export menus to an Excel file with optional filters.
   *
   * @param options
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(options: MenuExportOptions = {}): Promise<MenuExportResult> {
    try {
      const menus = await menuRepository.findForExport(options);

      const rows = menus.map((menu) => ({
        id: menu.id,
        name: menu.name,
        route: menu.route,
        parent_id: menu.parentId,
        parent_name: menu.parent?.name ?? '',
        icon: menu.icon ?? '',
        sort_order: menu.sortOrder,
        status: menu.isActive ? 'Active' : 'Inactive',
        created_at: formatDate(menu.createdAt),
        updated_at: formatDate(menu.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Menus',
        columns: MENU_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`Menu export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('menus-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting menus to Excel:');
      throw error;
    }
  }

  /**
   * Method to retrieve root-level menus with active children.
   *
   * @param skipCache
   *
   * @returns list of root menu records
   */
  async findRootMenus(skipCache = false): Promise<Menu[]> {
    try {
      const cacheKey = CacheKeys.menuRoot();

      if (!skipCache) {
        const cached = await getMenuCache<Menu[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const menus = await menuRepository.findRootMenus(true);
      await setMenuCache(cacheKey, menus);
      return menus;
    } catch (error) {
      logger.error({ error }, 'Error fetching root menus:');
      throw error;
    }
  }

  /**
   * Method to check whether a menu route already exists.
   *
   * @param route
   * @param excludeId
   *
   * @returns true if the route exists, otherwise false
   */
  async isRouteExists(route: string, excludeId?: number): Promise<boolean> {
    try {
      return menuRepository.routeExists(route, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking menu route ${route}:`);
      throw error;
    }
  }

  /**
   * Method to check whether a menu name already exists.
   *
   * @param name
   * @param excludeId
   *
   * @returns true if the name exists, otherwise false
   */
  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return menuRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking menu name ${name}:`);
      throw error;
    }
  }

  /**
   * Method to build a CSV or Excel import template for menus.
   *
   * @param format
   *
   * @returns template buffer with content type and filename
   */
  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(MENU_IMPORT_COLUMNS, format, 'menus');
  }

  /**
   * Method to import menus from a CSV or Excel file.
   *
   * @param buffer
   * @param filename
   * @param actor
   *
   * @returns import result with created, updated, pending, and failed counts
   */
  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, MENU_IMPORT_COLUMNS.map(({ key }) => key));
    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      try {
        const row = rows[index];
        const name = String(row.name || '').trim();
        const route = String(row.route || '').trim();
        const parentRoute = String(row.parent_route || '').trim();
        if (!name) throw new Error('name is required');
        if (!route) throw new Error('route is required');
        if (seen.has(route)) throw new Error(`Duplicate route in file: ${route}`);
        seen.add(route);
        let parentId: number | null = null;
        if (parentRoute) {
          const parent = await menuRepository.findByRouteForImport(parentRoute);
          if (!parent) throw new Error(`Parent menu not found for parent_route: ${parentRoute}`);
          parentId = parent.id;
        }
        const sortOrder = Number(String(row.sort_order || '0').trim());
        if (!Number.isInteger(sortOrder) || sortOrder < 0) {
          throw new Error('sort_order must be a non-negative integer');
        }
        const isActiveRaw = String(row.is_active || 'true').trim().toLowerCase();
        const payload = {
          name,
          route,
          parent_id: parentId,
          icon: String(row.icon || '').trim() || null,
          sort_order: sortOrder,
          is_active: !['false', '0', 'no', 'inactive'].includes(isActiveRaw),
        };
        const existing = await menuRepository.findByRouteForImport(route);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) throw new Error(`Menu not found for update: ${route}`);
        if (mutation.kind === 'pending') result.pending++;
        else if (existing) result.updated++;
        else result.created++;
      } catch (error) {
        result.failed++;
        result.errors.push({ row: index + 1, message: getErrorMessage(error) || 'Import row failed' });
      }
    }
    return result;
  }

  /**
   * Method to bulk update menu sort order values.
   *
   * @param menuOrders
   *
   * @returns true if reorder succeeded, otherwise false
   */
  async reorderMenus(menuOrders: { id: number; sort_order: number }[]): Promise<boolean> {
    try {
      const result = await menuRepository.updateSortOrder(menuOrders);
      if (result) {
        await this.refreshMenuCache();
        logger.info(`Menus reordered: ${menuOrders.length} items`);
      }
      return result;
    } catch (error) {
      logger.error({ error }, 'Error reordering menus:');
      throw error;
    }
  }

  /**
   * Method to update a menu's active/inactive status via the approval workflow.
   *
   * @param id
   * @param status
   * @param actor
   *
   * @returns applied or pending mutation result, or null if menu not found
   */
  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    actor: ApprovalActor
  ): Promise<MenuMutationResult | null> {
    try {
      const menu = await menuRepository.findByIdIncludingInactive(id);
      if (!menu) {
        return null;
      }

      const nextIsActive = toMenuIsActive(status);
      if (menu.isActive === nextIsActive) {
        return { kind: 'applied', data: menu };
      }

      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.MENU,
          menuRoute: MenuRoute.MENUS,
          actor,
          entityId: id,
          entityVersion: BigInt(menu.updatedAt),
          previousData: this.menuToSnapshot(menu),
          proposedData: { isActive: nextIsActive },
        },
        (entityId) => this.loadMenu(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshMenuCache();
        logger.info(`Menu status updated: ${menu.name} -> ${status} by user ${actor.userId}`);
      } else {
        logger.info(`Menu status update submitted for approval: ${menu.name} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating menu status with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to approve a pending menu approval request.
   *
   * @param requestId
   * @param actor
   * @param comment
   *
   * @returns the approved approval request record
   */
  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const request = await approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.MENU,
      'menu',
      actor,
      comment
    );

    await this.refreshMenuCache();

    return request;
  }

  /**
   * Method to reject a pending menu approval request.
   *
   * @param requestId
   * @param actor
   * @param reason
   *
   * @returns the rejected approval request record
   */
  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    const request = await rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.MENU,
      'menu',
      actor,
      reason
    );

    await this.refreshMenuCache();

    return request;
  }
}

export default new MenuService();
