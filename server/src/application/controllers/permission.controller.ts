import { logger } from '@config/logger';
import { UserRole } from '@constants/user.constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import permissionService from '@services/permission.service';
import rbacService from '@services/rbac.service';
import { Response } from 'express';

/**
 * Permission Controller
 * Handles HTTP requests for permission operations
 */
class PermissionController {
  /**
   * Method to retrieve permissions assigned to a role.
   *
   * @param req
   * @param res
   *
   * @returns object containing the role permissions map
   */
  async getRolePermissions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const roleIdRaw = req.query.role_id;
      const roleIdNum =
        typeof roleIdRaw === 'number' ? roleIdRaw : parseInt(String(roleIdRaw ?? ''), 10);

      if (!Number.isInteger(roleIdNum) || roleIdNum <= 0) {
        res.sendBadRequest('Role ID is required');
        return;
      }

      const result = await permissionService.getRolePermissions(roleIdNum);

      res.sendSuccess(result, 'Permissions retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in getRolePermissions controller');
      const errorMessage = getErrorMessage(error);

      if (errorMessage.includes('not found')) {
        res.sendNotFound(errorMessage);
        return;
      }

      res.sendServerError(errorMessage || 'Failed to retrieve permissions');
    }
  }

  /**
   * Method to retrieve the authenticated user's effective permissions.
   *
   * @param req
   * @param res
   *
   * @returns object containing role name and effective permission map
   */
  async getMyPermissions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const role = req.user?.role;

      if (!role) {
        res.sendUnauthorized('Authentication required');
        return;
      }

      const permissions = await rbacService.getEffectivePermissionMap(role);

      res.sendSuccess(
        {
          role,
          is_super_admin: (role as UserRole) === UserRole.SUPER_ADMIN,
          permissions,
        },
        'Permissions retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in getMyPermissions controller');
      const errorMessage = getErrorMessage(error);
      res.sendServerError(errorMessage || 'Failed to retrieve permissions');
    }
  }

  /**
   * Method to update permissions for a role.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated role permissions
   */
  async updateRolePermissions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { role_id: roleId, permissions } = req.body ?? {};

      if (!roleId) {
        res.sendBadRequest('Role ID is required (in body or query params)');
        return;
      }

      if (!permissions || !Array.isArray(permissions) || permissions.length === 0) {
        res.sendBadRequest('Permissions array is required and must not be empty');
        return;
      }

      const result = await permissionService.updateRolePermissions(
        {
          role_id: Number(roleId),
          permissions,
        },
        userId
      );

      res.sendSuccess(result, 'Permissions updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateRolePermissions controller');
      const errorMessage = getErrorMessage(error);

      if (errorMessage.includes('not found')) {
        res.sendNotFound(errorMessage);
        return;
      }

      if (errorMessage.includes('Menus not found')) {
        res.sendBadRequest(errorMessage);
        return;
      }

      res.sendServerError(errorMessage || 'Failed to update permissions');
    }
  }

  /**
   * Method to export role permissions to an Excel file.
   *
   * @param req
   * @param res
   *
   * @returns Excel file containing the exported permissions
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const roleIdRaw = req.query.role_id;
      const roleId =
        typeof roleIdRaw === 'number' ? roleIdRaw : parseInt(String(roleIdRaw ?? ''), 10);

      if (!Number.isInteger(roleId) || roleId <= 0) {
        res.sendBadRequest('Role ID is required');
        return;
      }

      const { search } = req.query as { search?: string };

      const { buffer, filename, rowCount } = await permissionService.exportToExcel({
        roleId,
        search: search as string | undefined,
      });

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Export-Row-Count', String(rowCount));
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in exportExcel permission controller');
      const errorMessage = getErrorMessage(error);

      if (errorMessage.includes('not found')) {
        res.sendNotFound(errorMessage);
        return;
      }

      res.sendServerError(errorMessage || 'Failed to export permissions');
    }
  }
}

export default new PermissionController();
