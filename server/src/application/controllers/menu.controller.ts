import { logger } from '@config/logger';
import { MenuResponseDTO, MenuSummaryDTO, MenuTreeResponseDTO } from '@dtos/menu.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import menuService from '@services/menu.service';
import { Response } from 'express';
import {
  handleApprovalAwareError,
  handleEntityApprovalApprove,
  handleEntityApprovalReject,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { parseMenuListIsActive, isAlreadyInactiveError } from '@application/helpers/status.helper';

/**
 * Menu Controller
 * Handles HTTP requests for menu operations
 */
class MenuController {
  /**
   * Method to create a new menu. It validates parent references and submits for approval.
   *
   * @param req
   * @param res
   *
   * @returns object containing the created menu or pending approval information
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, route, parent_id, icon, sort_order, is_active } = req.body;

      const nameExists = await menuService.isNameExists(name);
      if (nameExists) {
        res.sendConflict(`Menu with name '${name}' already exists`);
        return;
      }

      const result = await menuService.create(
        {
          name,
          route,
          parent_id: parent_id || null,
          icon: icon || null,
          sort_order: sort_order || 0,
          is_active: is_active !== undefined ? is_active : true,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MENU,
        pendingMessage: 'Menu creation submitted for approval',
        onApplied: (menu) =>
          res.sendCreated(MenuResponseDTO.fromModel(menu), 'Menu created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create menu controller:');
      const message = getErrorMessage(error);
      if (
        message.includes('Parent menu') ||
        message.includes('circular reference') ||
        message.includes('own parent')
      ) {
        res.sendBadRequest(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to create menu');
    }
  }

  /**
   * Method to retrieve all menus with optional filtering, sorting, and pagination.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of menus, pending creates, and pagination info
   */
  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        is_active,
        status,
        parent_id,
        sort_by: sortBy = 'sort_order',
        sort_order: sortOrder = 'ASC',
        refresh = 'false',
        include_approval,
      } = req.query;

      const result = await menuService.findAll({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string,
        isActive: parseMenuListIsActive(is_active, status),
        parentId: parent_id as number | null | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
        skipCache: refresh === 'true' || refresh === '1',
        includeApproval: include_approval !== 'false',
      });

      res.sendSuccess(
        {
          data: MenuResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pending_creates: PendingUserCreateApprovalDTO.fromModels(result.pendingCreates),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Menus retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll menus controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve menus');
    }
  }

  /**
   * Method to retrieve the menu tree in hierarchical structure, filtered by role permissions.
   *
   * @param req
   * @param res
   *
   * @returns object containing the menu tree nodes
   */
  async findMenuTree(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { active_only = 'true' } = req.query;
      const activeOnly = active_only === 'true';

      const menus = await menuService.findMenuTree(activeOnly, req.user?.role);

      res.sendSuccess(MenuTreeResponseDTO.fromTreeNodes(menus), 'Menu tree retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findMenuTree controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve menu tree');
    }
  }

  /**
   * Method to retrieve a menu by its ID.
   *
   * @param req
   * @param res
   *
   * @returns object containing the menu details or a not found response
   */
  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const menu = await menuService.findById(Number(id));

      if (!menu) {
        res.sendNotFound(`Menu with id ${id} not found`);
        return;
      }

      res.sendSuccess(MenuResponseDTO.fromModel(menu), 'Menu retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById menu controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve menu');
    }
  }

  /**
   * Method to retrieve a menu by its route path.
   *
   * @param req
   * @param res
   *
   * @returns object containing the menu details or a not found response
   */
  async findByRoute(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { route } = req.params;

      const menu = await menuService.findByRoute(route);

      if (!menu) {
        res.sendNotFound(`Menu with route '${route}' not found`);
        return;
      }

      res.sendSuccess(MenuResponseDTO.fromModel(menu), 'Menu retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findByRoute menu controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve menu');
    }
  }

  /**
   * Method to retrieve direct child menus for a parent menu.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of child menus
   */
  async findChildren(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Check if parent menu exists
      const parentMenu = await menuService.findById(Number(id));
      if (!parentMenu) {
        res.sendNotFound(`Menu with id ${id} not found`);
        return;
      }

      const children = await menuService.findChildren(Number(id));

      res.sendSuccess(MenuResponseDTO.fromModels(children), 'Menu children retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findChildren menu controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve menu children');
    }
  }

  /**
   * Method to update an existing menu. It validates parent references before submitting changes.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated menu or pending approval information
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, route, parent_id, icon, sort_order, is_active } = req.body;

      if (name) {
        const nameExists = await menuService.isNameExists(name, Number(id));
        if (nameExists) {
          res.sendConflict(`Menu with name '${name}' already exists`);
          return;
        }
      }

      const result = await menuService.update(
        Number(id),
        {
          name,
          route,
          parent_id,
          icon,
          sort_order,
          is_active,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`Menu with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MENU,
        entityId: Number(id),
        pendingMessage: 'Menu update submitted for approval',
        onApplied: (menu) =>
          res.sendSuccess(MenuResponseDTO.fromModel(menu), 'Menu updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update menu controller:');
      const message = getErrorMessage(error);
      if (
        message.includes('Parent menu') ||
        message.includes('circular reference') ||
        message.includes('own parent')
      ) {
        res.sendBadRequest(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to update menu');
    }
  }

  /**
   * Method to reorder menus by updating sort order values in bulk.
   *
   * @param req
   * @param res
   *
   * @returns success response when menus are reordered
   */
  async reorderMenus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { menuOrders } = req.body;

      const result = await menuService.reorderMenus(menuOrders);

      if (!result) {
        res.sendServerError('Failed to reorder menus');
        return;
      }

      res.sendSuccess(null, 'Menus reordered successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in reorderMenus controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to reorder menus');
    }
  }

  /**
   * Method to delete an existing menu via soft delete and approval workflow.
   *
   * @param req
   * @param res
   *
   * @returns object containing the deleted menu or pending approval information
   */
  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await menuService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`Menu with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MENU,
        entityId: Number(id),
        pendingMessage: 'Menu deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'Menu deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete menu controller:');
      const message = getErrorMessage(error);
      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete menu');
    }
  }

  /**
   * Method to retrieve all active menus for dropdowns and summaries.
   *
   * @param _req
   * @param res
   *
   * @returns object containing the list of active menus
   */
  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        parent_id,
        sort_by: sortBy = 'sort_order',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await menuService.listActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        parentId: parent_id !== undefined ? Number(parent_id) : undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: MenuSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active menus retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive menus controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active menus');
    }
  }

  /**
   * Method to export menus to an Excel file with optional filtering and sorting.
   *
   * @param req
   * @param res
   *
   * @returns Excel file containing the exported menus
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        is_active,
        status,
        parent_id,
        sort_by: sortBy = 'sort_order',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const isActiveFilter = parseMenuListIsActive(is_active, status);
      const parentId =
        parent_id === 'null' || parent_id === ''
          ? null
          : parent_id !== undefined
            ? Number(parent_id)
            : undefined;

      const { buffer, filename, rowCount } = await menuService.exportToExcel({
        search: search as string | undefined,
        isActive: isActiveFilter,
        parentId,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Export-Row-Count', String(rowCount));
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in exportExcel menu controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export menus');
    }
  }

  /**
   * Method to download a CSV or Excel import template for menus.
   *
   * @param req
   * @param res
   *
   * @returns import template file as a download response
   */
  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
      const template = await menuService.getImportTemplate(format);
      res.setHeader('Content-Type', template.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${template.filename}"`);
      res.send(template.buffer);
    } catch (error) {
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  /**
   * Method to import menus from an uploaded CSV or Excel file.
   *
   * @param req
   * @param res
   *
   * @returns object containing import result counts and errors
   */
  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.file?.buffer) return void res.sendBadRequest('Import file is required (field name: file)');
      const result = await menuService.importFromFile(
        req.file.buffer, req.file.originalname || 'import.csv', toApprovalActor(req)
      );
      res.sendSuccess(result, 'Menu import completed');
    } catch (error) {
      const message = getErrorMessage(error) || 'Failed to import menus';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) return void res.sendBadRequest(message);
      res.sendServerError(message);
    }
  }

  /**
   * Method to approve a menu approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the approved menu or pending approval information
   */
  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, menuService.approveApprovalRequest.bind(menuService), {
      findEntity: (entityId) => menuService.findById(entityId),
      toEntityDto: (menu) => MenuResponseDTO.fromModel(menu),
      successApproveMessage: 'Menu approval request approved successfully',
      successRejectMessage: 'Menu approval request rejected successfully',
      failureApproveMessage: 'Failed to approve menu approval request',
      failureRejectMessage: 'Failed to reject menu approval request',
      errorApproveLog: 'Error approving menu approval request',
      errorRejectLog: 'Error rejecting menu approval request',
    });
  }

  /**
   * Method to reject a menu approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the rejected approval request details
   */
  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, menuService.rejectApprovalRequest.bind(menuService), {
      successRejectMessage: 'Menu approval request rejected successfully',
      failureRejectMessage: 'Failed to reject menu approval request',
      errorRejectLog: 'Error rejecting menu approval request',
    });
  }

  /**
   * Method to update the status of a menu.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated menu or pending approval information
   */
  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const result = await menuService.updateStatus(Number(id), status, toApprovalActor(req));
      if (!result) {
        res.sendNotFound(`Menu with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MENU,
        entityId: Number(id),
        pendingMessage: 'Menu status update submitted for approval',
        onApplied: (menu) =>
          res.sendSuccess(MenuResponseDTO.fromModel(menu), 'Menu status updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus menu controller');
      handleApprovalAwareError(error, res, 'Failed to update menu status');
    }
  }
}

export default new MenuController();
