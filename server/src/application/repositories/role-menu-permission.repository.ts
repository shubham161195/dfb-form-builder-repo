/**
 * Role Menu Permission Repository
 * Data access layer for role-to-menu permission mappings.
 */

import prisma from '../databases/prisma/prisma.client';
import { Prisma, RoleMenuPermission } from '@prisma/client';
import { logger } from '@config/logger';
import { withTransaction } from '@helpers/db-transaction.helper';

/** Input payload for creating or updating a role-menu permission row */
export type RoleMenuPermissionInput = {
  roleId: number;
  menuId: number;
  canView?: boolean;
  canAdd?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canExport?: boolean;
  canStatus?: boolean;
  canApproval?: boolean;
  canImport?: boolean;
};

/** Repository for role-menu permission reads and upserts */
export class RoleMenuPermissionRepository {
  /**
   * Find all permissions assigned to a role
   *
   * @param roleId
   * @param options
   *
   * @returns list of role-menu permission records
   */
  async findByRoleId(
    roleId: number,
    options?: { canView?: boolean; includeMenu?: boolean }
  ): Promise<
    (RoleMenuPermission & { menu?: { id: number; name: string; route: string } | null })[]
  > {
    try {
      const where: Prisma.RoleMenuPermissionWhereInput = { roleId };
      if (options?.canView !== undefined) {
        where.canView = options.canView;
      }

      return await prisma.roleMenuPermission.findMany({
        where,
        include:
          options?.includeMenu === false
            ? undefined
            : {
                menu: {
                  select: { id: true, name: true, route: true },
                },
              },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding permissions by role:');
      throw error;
    }
  }

  /**
   * Find a single permission row for a role and menu pair
   *
   * @param roleId
   * @param menuId
   *
   * @returns permission record or null if not found
   */
  async findByRoleAndMenu(roleId: number, menuId: number): Promise<RoleMenuPermission | null> {
    try {
      return await prisma.roleMenuPermission.findUnique({
        where: { roleId_menuId: { roleId, menuId } },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding permission by role and menu:');
      throw error;
    }
  }

  /**
   * Create or update one role-menu permission row
   *
   * @param data
   *
   * @returns upserted permission record
   */
  async upsert(data: RoleMenuPermissionInput): Promise<RoleMenuPermission> {
    try {
      return await prisma.roleMenuPermission.upsert({
        where: { roleId_menuId: { roleId: data.roleId, menuId: data.menuId } },
        create: {
          roleId: data.roleId,
          menuId: data.menuId,
          canView: data.canView ?? false,
          canAdd: data.canAdd ?? false,
          canEdit: data.canEdit ?? false,
          canDelete: data.canDelete ?? false,
          canExport: data.canExport ?? false,
          canStatus: data.canStatus ?? false,
          canApproval: data.canApproval ?? false,
          canImport: data.canImport ?? false,
        },
        update: {
          canView: data.canView ?? false,
          canAdd: data.canAdd ?? false,
          canEdit: data.canEdit ?? false,
          canDelete: data.canDelete ?? false,
          canExport: data.canExport ?? false,
          canStatus: data.canStatus ?? false,
          canApproval: data.canApproval ?? false,
          canImport: data.canImport ?? false,
        },
      });
    } catch (error) {
      logger.error({ error }, 'Error upserting role menu permission:');
      throw error;
    }
  }

  /**
   * Create or update multiple role-menu permission rows in one transaction
   *
   * @param records
   *
   * @returns list of upserted permission records
   */
  async bulkUpsert(records: RoleMenuPermissionInput[]): Promise<RoleMenuPermission[]> {
    try {
      return await withTransaction(
        {
          module: 'role-menu-permission',
          action: 'ROLE_MENU_PERMISSION_BULK_UPSERT',
          entityType: 'ROLE_MENU_PERMISSION',
          data: { recordCount: records.length },
        },
        async (tx) => {
          const results: RoleMenuPermission[] = [];
          for (const record of records) {
            const upserted = await tx.roleMenuPermission.upsert({
              where: { roleId_menuId: { roleId: record.roleId, menuId: record.menuId } },
              create: {
                roleId: record.roleId,
                menuId: record.menuId,
                canView: record.canView ?? false,
                canAdd: record.canAdd ?? false,
                canEdit: record.canEdit ?? false,
                canDelete: record.canDelete ?? false,
                canExport: record.canExport ?? false,
                canStatus: record.canStatus ?? false,
                canApproval: record.canApproval ?? false,
                canImport: record.canImport ?? false,
              },
              update: {
                canView: record.canView ?? false,
                canAdd: record.canAdd ?? false,
                canEdit: record.canEdit ?? false,
                canDelete: record.canDelete ?? false,
                canExport: record.canExport ?? false,
                canStatus: record.canStatus ?? false,
                canApproval: record.canApproval ?? false,
                canImport: record.canImport ?? false,
              },
            });
            results.push(upserted);
          }
          return results;
        }
      );
    } catch (error) {
      logger.error({ error }, 'Error bulk upserting role menu permissions:');
      throw error;
    }
  }
}

/**
 * Singleton repository instance used across the application.
 */
const roleMenuPermissionRepository = new RoleMenuPermissionRepository();

export default roleMenuPermissionRepository;
