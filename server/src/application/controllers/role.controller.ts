import { logger } from '@config/logger';
import { RoleResponseDTO, RoleSummaryDTO } from '@dtos/role.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import roleService from '@services/role.service';
import { Response } from 'express';
import {
  handleApprovalAwareError,
  handleEntityApprovalApprove,
  handleEntityApprovalReject,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { parseRoleListStatus, isAlreadyInactiveError } from '@application/helpers/status.helper';

/**
 * Role Controller
 * Handles HTTP requests for role operations
 */
class RoleController {
  /**
   * Method to create a new role. It checks for duplicate names and submits for approval.
   *
   * @param req
   * @param res
   *
   * @returns object containing the created role or pending approval information
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, description, is_active } = req.body;

      const nameExists = await roleService.isNameExists(name);
      if (nameExists) {
        res.sendConflict(`Role with name '${name}' already exists`);
        return;
      }

      const result = await roleService.create(
        { name, description, status: is_active },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.ROLE,
        pendingMessage: 'Role creation submitted for approval',
        onApplied: (role) =>
          res.sendCreated(RoleResponseDTO.fromModel(role), 'Role created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create role controller');
      handleApprovalAwareError(error, res, 'Failed to create role');
    }
  }

  /**
   * Method to retrieve all roles with optional filtering, sorting, and pagination.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of roles, pending creates, and pagination info
   */
  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        status,
        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await roleService.findAll({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string,
        status: parseRoleListStatus(status),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
        includeApproval: include_approval !== 'false',
        skipCache: refresh === 'true' || refresh === '1',
      });

      res.sendSuccess(
        {
          data: RoleResponseDTO.fromModelsWithPendingCreates(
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
        'Roles retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll roles controller');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve roles');
    }
  }

  /**
   * Method to retrieve a role by its ID.
   *
   * @param req
   * @param res
   *
   * @returns object containing the role details or a not found response
   */
  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const role = await roleService.findById(Number(id));

      if (!role) {
        res.sendNotFound(`Role with id ${id} not found`);
        return;
      }

      res.sendSuccess(RoleResponseDTO.fromModel(role), 'Role retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById role controller');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve role');
    }
  }

  /**
   * Method to update an existing role. It checks for duplicate names before submitting changes.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated role or pending approval information
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, description, is_active } = req.body;

      if (name) {
        const nameExists = await roleService.isNameExists(name, Number(id));
        if (nameExists) {
          res.sendConflict(`Role with name '${name}' already exists`);
          return;
        }
      }

      const result = await roleService.update(
        Number(id),
        { name, description, status: is_active },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`Role with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.ROLE,
        entityId: Number(id),
        pendingMessage: 'Role update submitted for approval',
        onApplied: (role) =>
          res.sendSuccess(RoleResponseDTO.fromModel(role), 'Role updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update role controller');
      handleApprovalAwareError(error, res, 'Failed to update role');
    }
  }

  /**
   * Method to delete an existing role via soft delete and approval workflow.
   *
   * @param req
   * @param res
   *
   * @returns object containing the deleted role or pending approval information
   */
  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await roleService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`Role with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.ROLE,
        entityId: Number(id),
        pendingMessage: 'Role deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'Role deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete role controller');
      const message = getErrorMessage(error);
      if (message.includes('You cannot delete this role')) {
        res.sendBadRequest(message);
        return;
      }
      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete role');
    }
  }

  /**
   * Method to retrieve all active roles for dropdowns and summaries.
   *
   * @param _req
   * @param res
   *
   * @returns object containing the list of active roles
   */
  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await roleService.listActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: RoleSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active roles retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive roles controller');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active roles');
    }
  }

  /**
   * Method to export roles to an Excel file with optional filtering and sorting.
   *
   * @param req
   * @param res
   *
   * @returns Excel file containing the exported roles
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,
        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await roleService.exportToExcel({
        search: search as string | undefined,
        status: parseRoleListStatus(status),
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
      logger.error({ error: error }, 'Error in exportExcel role controller');
      res.sendServerError(getErrorMessage(error) || 'Failed to export roles');
    }
  }

  /**
   * Method to download a CSV or Excel import template for roles.
   *
   * @param req
   * @param res
   *
   * @returns import template file as a download response
   */
  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
      const template = await roleService.getImportTemplate(format);
      res.setHeader('Content-Type', template.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${template.filename}"`);
      res.send(template.buffer);
    } catch (error) {
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  /**
   * Method to import roles from an uploaded CSV or Excel file.
   *
   * @param req
   * @param res
   *
   * @returns object containing import result counts and errors
   */
  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.file?.buffer) return void res.sendBadRequest('Import file is required (field name: file)');
      const result = await roleService.importFromFile(
        req.file.buffer, req.file.originalname || 'import.csv', toApprovalActor(req)
      );
      res.sendSuccess(result, 'Role import completed');
    } catch (error) {
      const message = getErrorMessage(error) || 'Failed to import roles';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) return void res.sendBadRequest(message);
      res.sendServerError(message);
    }
  }

  /**
   * Method to approve a role approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the approved role or pending approval information
   */
  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, roleService.approveApprovalRequest.bind(roleService), {
      findEntity: (entityId) => roleService.findById(entityId),
      toEntityDto: (role) => RoleResponseDTO.fromModel(role),
      successApproveMessage: 'Role approval request approved successfully',
      successRejectMessage: 'Role approval request rejected successfully',
      failureApproveMessage: 'Failed to approve role approval request',
      failureRejectMessage: 'Failed to reject role approval request',
      errorApproveLog: 'Error approving role approval request',
      errorRejectLog: 'Error rejecting role approval request',
    });
  }

  /**
   * Method to reject a role approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the rejected approval request details
   */
  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, roleService.rejectApprovalRequest.bind(roleService), {
      successRejectMessage: 'Role approval request rejected successfully',
      failureRejectMessage: 'Failed to reject role approval request',
      errorRejectLog: 'Error rejecting role approval request',
    });
  }

  /**
   * Method to update the status of a role.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated role or pending approval information
   */
  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const result = await roleService.updateStatus(Number(id), status, toApprovalActor(req));
      if (!result) {
        res.sendNotFound(`Role with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.ROLE,
        entityId: Number(id),
        pendingMessage: 'Role status update submitted for approval',
        onApplied: (role) =>
          res.sendSuccess(RoleResponseDTO.fromModel(role), 'Role status updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus role controller');
      handleApprovalAwareError(error, res, 'Failed to update role status');
    }
  }
}

export default new RoleController();
