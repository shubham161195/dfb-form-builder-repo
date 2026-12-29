import { logger } from '@config/logger';
import { CacheKeys, CacheTTL } from '@constants/cache.constants';
import { MenuRoute, PermissionAction } from '@constants/rbac.constants';
import { UserRole } from '@constants/user.constants';
import redisService from '@helpers/redis.helper';
import roleMenuPermissionRepository from '@repositories/role-menu-permission.repository';
import roleRepository from '@repositories/role.repository';

type MenuPermissionFlags = Record<PermissionAction, boolean>;
type RolePermissionMap = Record<string, MenuPermissionFlags>;

const FULL_ACCESS_FLAGS: MenuPermissionFlags = {
  [PermissionAction.VIEW]: true,
  [PermissionAction.ADD]: true,
  [PermissionAction.EDIT]: true,
  [PermissionAction.DELETE]: true,
  [PermissionAction.EXPORT]: true,
  [PermissionAction.IMPORT]: true,
  [PermissionAction.STATUS]: true,
  [PermissionAction.APPROVAL]: true,
};

function isSuperAdmin(roleName: string): boolean {
  return (roleName as UserRole) === UserRole.SUPER_ADMIN;
}

/**
 * RBAC Service
 * Resolves and caches role-based menu permission maps
 */
class RbacService {
  /**
   * Method to retrieve the cached permission map for a role by name.
   *
   * @param roleName
   *
   * @returns map of menu routes to permission flags
   */
  async getRolePermissionMap(roleName: string): Promise<RolePermissionMap> {
    const cacheKey = CacheKeys.rolePermissions(roleName);

    try {
      const cached = await redisService.get<RolePermissionMap>(cacheKey);
      if (cached) {
        return cached;
      }
    } catch (error) {
      logger.warn({ error }, `RBAC cache read failed for role ${roleName}:`);
    }

    const map = await this.loadFromDb(roleName);

    try {
      await redisService.set(cacheKey, map, CacheTTL.MEDIUM);
    } catch (error) {
      logger.warn({ error }, `RBAC cache write failed for role ${roleName}:`);
    }

    return map;
  }

  private async loadFromDb(roleName: string): Promise<RolePermissionMap> {
    const role = await roleRepository.findByName(roleName);
    if (!role) {
      logger.warn(`RBAC: role "${roleName}" not found; denying all permissions`);
      return {};
    }

    const permissions = await roleMenuPermissionRepository.findByRoleId(role.id, {
      includeMenu: true,
    });

    const map: RolePermissionMap = {};
    for (const permission of permissions) {
      const route = permission.menu?.route;
      if (!route) {
        continue;
      }

      map[route] = {
        [PermissionAction.VIEW]: Boolean(permission.canView),
        [PermissionAction.ADD]: Boolean(permission.canAdd),
        [PermissionAction.EDIT]: Boolean(permission.canEdit),
        [PermissionAction.DELETE]: Boolean(permission.canDelete),
        [PermissionAction.EXPORT]: Boolean(permission.canExport),
        [PermissionAction.IMPORT]: Boolean(permission.canImport),
        [PermissionAction.STATUS]: Boolean(permission.canStatus),
        [PermissionAction.APPROVAL]: Boolean(permission.canApproval),
      };
    }

    return map;
  }

  /**
   * Method to retrieve effective permissions from stored role-menu flags.
   * Super admin keeps full access to RBAC Permission so a lockout can be recovered.
   *
   * @param roleName
   *
   * @returns map of menu routes to permission flags
   */
  async getEffectivePermissionMap(roleName: string): Promise<RolePermissionMap> {
    const map = { ...(await this.getRolePermissionMap(roleName)) };
    if (isSuperAdmin(roleName)) {
      map[MenuRoute.PERMISSIONS] = { ...FULL_ACCESS_FLAGS };
    }
    return map;
  }

  /**
   * Method to check whether a role has a specific permission on a menu route.
   *
   * @param roleName
   * @param menuRoute
   * @param action
   *
   * @returns true if permitted, otherwise false
   */
  async hasPermission(
    roleName: string,
    menuRoute: string,
    action: PermissionAction
  ): Promise<boolean> {
    if (isSuperAdmin(roleName) && menuRoute === MenuRoute.PERMISSIONS) {
      return true;
    }

    const map = await this.getRolePermissionMap(roleName);
    const flags = map[menuRoute];
    if (!flags) {
      return false;
    }

    return flags[action] === true;
  }

  /**
   * Method to invalidate the cached permission map for a role.
   *
   * @param roleName
   *
   * @returns void
   */
  async invalidateRole(roleName: string): Promise<void> {
    try {
      await redisService.del(CacheKeys.rolePermissions(roleName));
      logger.info(`RBAC cache invalidated for role ${roleName}`);
    } catch (error) {
      logger.warn({ error }, `RBAC cache invalidation failed for role ${roleName}:`);
    }
  }
}

export default new RbacService();
