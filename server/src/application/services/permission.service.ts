import { logger } from '@config/logger';
import { RoleMenuPermission } from '@prisma/client';
import roleMenuPermissionRepository from '@repositories/role-menu-permission.repository';
import menuRepository from '@repositories/menu.repository';
import roleRepository from '@repositories/role.repository';
import rbacService from '@services/rbac.service';
import { invalidateMenuCache } from '@application/helpers/menu-cache.helper';
import {
  MenuPermissionDTO,
  PermissionFlags,
  RolePermissionsResponseDTO,
  UpdatePermissionsRequestDTO,
} from '@dtos/permission.dto';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  PERMISSION_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';

export type PermissionExportOptions = {
  roleId: number;
  search?: string;
};

export interface PermissionExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}

/**
 * Permission Service
 * Business logic for role-menu permission reads, updates, and export
 */
class PermissionService {
  private formatPermissionFlag(value: boolean): string {
    return value ? 'Yes' : 'No';
  }

  private filterMenusBySearch<T extends { name: string; route: string }>(
    menus: T[],
    search?: string
  ): T[] {
    if (!search) {
      return menus;
    }

    const normalizedSearch = search.toLowerCase();
    return menus.filter(
      (menu) =>
        menu.name.toLowerCase().includes(normalizedSearch) ||
        menu.route.toLowerCase().includes(normalizedSearch)
    );
  }
  /**
   * Method to retrieve all menu permissions for a role.
   *
   * @param roleId
   *
   * @returns role permissions response with per-menu flags
   */
  async getRolePermissions(roleId: number): Promise<RolePermissionsResponseDTO> {
    try {
      const role = await roleRepository.findById(roleId);
      if (!role) {
        throw new Error(`Role with id ${roleId} not found`);
      }

      const menus = await menuRepository.findAllActive();
      const rolePermissions = await roleMenuPermissionRepository.findByRoleId(roleId, {
        includeMenu: true,
      });

      const permissionMap = new Map<number, (typeof rolePermissions)[number]>();
      rolePermissions.forEach((permission) => {
        permissionMap.set(permission.menuId, permission);
      });

      const permissions: MenuPermissionDTO[] = menus.map((menu) => {
        const rolePermission = permissionMap.get(menu.id);
        return {
          menu_id: menu.id,
          permissions: {
            view: Boolean(rolePermission?.canView),
            add: Boolean(rolePermission?.canAdd),
            edit: Boolean(rolePermission?.canEdit),
            delete: Boolean(rolePermission?.canDelete),
            export: Boolean(rolePermission?.canExport),
            import: Boolean(rolePermission?.canImport),
            status: Boolean(rolePermission?.canStatus),
            approval: Boolean(rolePermission?.canApproval),
          },
        };
      });

      return { role_id: roleId, permissions };
    } catch (error) {
      logger.error({ error }, `Error fetching permissions for role ${roleId}:`);
      throw error;
    }
  }

  private normalizePermissions(permissions: PermissionFlags): PermissionFlags {
    const normalized: PermissionFlags = {
      view: Boolean(permissions.view),
      add: Boolean(permissions.add),
      edit: Boolean(permissions.edit),
      delete: Boolean(permissions.delete),
      export: Boolean(permissions.export),
      import: Boolean(permissions.import),
      status: Boolean(permissions.status),
      approval: Boolean(permissions.approval),
    };

    if (!normalized.view) {
      normalized.add = false;
      normalized.edit = false;
      normalized.delete = false;
      normalized.export = false;
      normalized.import = false;
      normalized.status = false;
      normalized.approval = false;
    }

    return normalized;
  }

  /**
   * Method to bulk update menu permissions for a role.
   *
   * @param data
   * @param userId
   *
   * @returns updated role permissions response
   */
  async updateRolePermissions(
    data: UpdatePermissionsRequestDTO,
    userId?: number
  ): Promise<RolePermissionsResponseDTO> {
    try {
      const role = await roleRepository.findById(data.role_id);
      if (!role) {
        throw new Error(`Role with id ${data.role_id} not found`);
      }

      const menuIds = data.permissions.map((p) => p.menu_id);
      const menus = await menuRepository.findAll({
        where: { id: { in: menuIds }, deletedAt: null },
      });

      if (menus.length !== menuIds.length) {
        const foundMenuIds = menus.map((m) => m.id);
        const missingMenuIds = menuIds.filter((id) => !foundMenuIds.includes(id));
        throw new Error(`Menus not found: ${missingMenuIds.join(', ')}`);
      }

      const permissionRecords = data.permissions.map((perm) => {
        const normalized = this.normalizePermissions({
          view: perm.view ?? false,
          add: perm.add ?? false,
          edit: perm.edit ?? false,
          delete: perm.delete ?? false,
          export: perm.export ?? false,
          import: perm.import ?? false,
          status: perm.status ?? false,
          approval: perm.approval ?? false,
        });

        return {
          roleId: data.role_id,
          menuId: perm.menu_id,
          canView: Boolean(normalized.view),
          canAdd: Boolean(normalized.add),
          canEdit: Boolean(normalized.edit),
          canDelete: Boolean(normalized.delete),
          canExport: Boolean(normalized.export),
          canImport: Boolean(normalized.import),
          canStatus: Boolean(normalized.status),
          canApproval: Boolean(normalized.approval),
        };
      });

      logger.info(
        { role_id: data.role_id, recordCount: permissionRecords.length, userId },
        `Starting bulk upsert for role ${data.role_id}`
      );

      await roleMenuPermissionRepository.bulkUpsert(permissionRecords);
      await rbacService.invalidateRole(role.name);
      await invalidateMenuCache();

      return this.getRolePermissions(data.role_id);
    } catch (error) {
      logger.error({ error }, `Error updating permissions for role ${data.role_id}:`);
      throw error;
    }
  }

  /**
   * Method to export role permissions to an Excel file.
   *
   * @param options
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(options: PermissionExportOptions): Promise<PermissionExportResult> {
    try {
      const role = await roleRepository.findByIdIncludingInactive(options.roleId);
      if (!role) {
        throw new Error(`Role with id ${options.roleId} not found`);
      }

      const menus = this.filterMenusBySearch(await menuRepository.findAllActive(), options.search);
      const rolePermissions = await roleMenuPermissionRepository.findByRoleId(options.roleId, {
        includeMenu: true,
      });

      const permissionMap = new Map<number, (typeof rolePermissions)[number]>();
      rolePermissions.forEach((permission) => {
        permissionMap.set(permission.menuId, permission);
      });

      const rows = menus.map((menu) => {
        const rolePermission = permissionMap.get(menu.id);
        return {
          role_id: role.id,
          role_name: role.name,
          menu_id: menu.id,
          menu_name: menu.name,
          menu_route: menu.route,
          view: this.formatPermissionFlag(Boolean(rolePermission?.canView)),
          add: this.formatPermissionFlag(Boolean(rolePermission?.canAdd)),
          edit: this.formatPermissionFlag(Boolean(rolePermission?.canEdit)),
          delete: this.formatPermissionFlag(Boolean(rolePermission?.canDelete)),
          export: this.formatPermissionFlag(Boolean(rolePermission?.canExport)),
          import: this.formatPermissionFlag(Boolean(rolePermission?.canImport)),
          status: this.formatPermissionFlag(Boolean(rolePermission?.canStatus)),
          approval: this.formatPermissionFlag(Boolean(rolePermission?.canApproval)),
        };
      });

      const payload: ExcelExportPayload = {
        sheetName: 'Permissions',
        columns: PERMISSION_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload, 'permission-excel-export.worker.js');

      logger.info(`Permission export generated for role ${role.id}: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename(`permissions-role-${role.id}-export`),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, `Error exporting permissions for role ${options.roleId}:`);
      throw error;
    }
  }

  /**
   * Method to grant all permission flags for a role-menu pair.
   *
   * @param roleId
   * @param menuId
   * @param userId
   *
   * @returns the upserted permission record
   */
  async setSelectAllForMenu(
    roleId: number,
    menuId: number,
    userId?: number
  ): Promise<RoleMenuPermission> {
    try {
      const role = await roleRepository.findById(roleId);
      if (!role) {
        throw new Error(`Role with id ${roleId} not found`);
      }

      const menu = await menuRepository.findById(menuId);
      if (!menu) {
        throw new Error(`Menu with id ${menuId} not found`);
      }

      const permission = await roleMenuPermissionRepository.upsert({
        roleId,
        menuId,
        canView: true,
        canAdd: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
        canImport: true,
        canStatus: true,
        canApproval: true,
      });

      logger.info(
        { roleId, menuId, userId },
        `Select-all permissions set for role ${roleId}, menu ${menuId}`
      );

      await rbacService.invalidateRole(role.name);
      await invalidateMenuCache();
      return permission;
    } catch (error) {
      logger.error({ error }, `Error setting select-all for role ${roleId}, menu ${menuId}:`);
      throw error;
    }
  }

  /**
   * Method to clear all permission flags for a role-menu pair.
   *
   * @param roleId
   * @param menuId
   * @param userId
   *
   * @returns the upserted permission record with all flags disabled
   */
  async clearMenuPermissions(
    roleId: number,
    menuId: number,
    userId?: number
  ): Promise<RoleMenuPermission> {
    try {
      const role = await roleRepository.findById(roleId);
      if (!role) {
        throw new Error(`Role with id ${roleId} not found`);
      }

      const menu = await menuRepository.findById(menuId);
      if (!menu) {
        throw new Error(`Menu with id ${menuId} not found`);
      }

      const permission = await roleMenuPermissionRepository.upsert({
        roleId,
        menuId,
        canView: false,
        canAdd: false,
        canEdit: false,
        canDelete: false,
        canExport: false,
        canImport: false,
        canStatus: false,
        canApproval: false,
      });

      logger.info(
        { roleId, menuId, userId },
        `Permissions cleared for role ${roleId}, menu ${menuId}`
      );

      await rbacService.invalidateRole(role.name);
      await invalidateMenuCache();
      return permission;
    } catch (error) {
      logger.error({ error }, `Error clearing permissions for role ${roleId}, menu ${menuId}:`);
      throw error;
    }
  }
}

export default new PermissionService();
