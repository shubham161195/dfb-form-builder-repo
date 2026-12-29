'use strict';

import { logger } from '@config/logger';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import userService from '@services/user.service';
import { UserResponseDTO, UserSummaryDTO } from '@application/dtos/user.dto';
import { PendingUserCreateApprovalDTO, ApprovalRequestDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import {
  handleApprovalAwareError,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { isAlreadyInactiveError } from '@application/helpers/status.helper';
import { Response } from 'express';

/**
 * User Controller
 * Handles HTTP requests for user operations
 */
class UserController {
  /**
   * Method to create a new user. It checks for duplicate email and mobile, then submits for approval.
   *
   * @param req
   * @param res
   *
   * @returns object containing the created user or pending approval information
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        name,
        email,
        password,
        mobile,
        mobile_no2,
        remarks,
        photo_id,
        role_id,
        shift_id,
        branch_ids,
      } = req.body;

      const emailExists = await userService.isEmailExists(email);
      if (emailExists) {
        res.sendConflict(`User with email '${email}' already exists`);
        return;
      }

      if (mobile) {
        const mobileExists = await userService.isMobileExists(mobile);
        if (mobileExists) {
          res.sendConflict(`User with mobile '${mobile}' already exists`);
          return;
        }
      }

      const result = await userService.create(
        {
          name,
          email,
          password,
          mobile,
          mobile_no2,
          remarks,
          photo_id,
          role_id,
          shift_id,
          branch_ids,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.USER,
        pendingMessage: 'User creation submitted for approval',
        onApplied: (user) =>
          res.sendCreated(UserResponseDTO.fromModel(user), 'User created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create user controller');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to create user');
    }
  }

  /**
   * Method to retrieve all users with optional filtering, sorting, and pagination.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of users, pending creates, and pagination info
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
      const result = await userService.findAll(
        {
          page: Number(page),
          limit: Number(per_page ?? limit ?? 10),
          search: search as string,
          status: status as string,
          sortBy: sortBy as string,
          sortOrder: sortOrder as 'ASC' | 'DESC',
          includeApproval: include_approval !== 'false',
          skipCache: refresh === 'true' || refresh === '1',
        },
        toApprovalActor(req)
      );

      res.sendSuccess(
        {
          data: UserSummaryDTO.fromModels(
            result.data,
            result.approvalByUserId,
            result.approvalLookups
          ),
          pending_creates: PendingUserCreateApprovalDTO.fromModels(
            result.pendingCreates,
            result.approvalLookups
          ),
          pagination: result.pagination,
        },
        'Users retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll users controller');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve users');
    }
  }

  /**
   * Method to retrieve a user by its ID.
   *
   * @param req
   * @param res
   *
   * @returns object containing the user details or a not found response
   */
  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const user = await userService.findById(Number(id), toApprovalActor(req));

      if (!user) {
        res.sendNotFound(`User with id ${id} not found`);
        return;
      }

      res.sendSuccess(UserResponseDTO.fromModel(user), 'User retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById user controller');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      res.sendServerError(message || 'Failed to retrieve user');
    }
  }

  /**
   * Method to update an existing user. It checks for duplicate email and mobile before submitting changes.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated user or pending approval information
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const {
        name,
        email,
        mobile,
        mobile_no2,
        remarks,
        photo_id,
        role_id,
        shift_id,
        branch_ids,
        status,
      } = req.body;

      if (email) {
        const emailExists = await userService.isEmailExists(email, Number(id));
        if (emailExists) {
          res.sendConflict(`User with email '${email}' already exists`);
          return;
        }
      }

      if (mobile) {
        const mobileExists = await userService.isMobileExists(mobile, Number(id));
        if (mobileExists) {
          res.sendConflict(`User with mobile '${mobile}' already exists`);
          return;
        }
      }

      const result = await userService.update(
        Number(id),
        {
          name,
          email,
          mobile,
          mobile_no2,
          remarks,
          photo_id,
          role_id,
          shift_id,
          branch_ids,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`User with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.USER,
        entityId: Number(id),
        pendingMessage: 'User update submitted for approval',
        onApplied: (user) =>
          res.sendSuccess(UserResponseDTO.fromModel(user), 'User updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update user controller');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to update user');
    }
  }

  /**
   * Method to delete an existing user via soft delete and approval workflow.
   *
   * @param req
   * @param res
   *
   * @returns object containing the deleted user or pending approval information
   */
  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await userService.delete(Number(id), toApprovalActor(req));
      if (!result) {
        res.sendNotFound(`User with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.USER,
        entityId: Number(id),
        pendingMessage: 'User deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'User deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete user controller');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete user');
    }
  }

  /**
   * Method to retrieve all active users for dropdowns and summaries.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of active users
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

      const result = await userService.listActive(toApprovalActor(req), {
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: UserSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active users retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive users controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active users');
    }
  }

  /**
   * Method to approve a user approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the approved user or approval request details
   */
  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const actor = toApprovalActor(req);
      const request = await userService.approveApprovalRequest(
        Number(req.params.requestId),
        actor,
        req.body.comment
      );

      if (request.entityId) {
        const user = await userService.findById(request.entityId, actor);
        if (user) {
          res.sendSuccess(
            UserResponseDTO.fromModel(user),
            'User approval request approved successfully'
          );
          return;
        }
      }

      res.sendSuccess(
        ApprovalRequestDTO.fromModel(request),
        'User approval request approved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error approving user approval request');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to approve user approval request');
    }
  }

  /**
   * Method to reject a user approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the rejected approval request details
   */
  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await userService.rejectApprovalRequest(
        Number(req.params.requestId),
        toApprovalActor(req),
        req.body.reason
      );
      res.sendSuccess(
        ApprovalRequestDTO.fromModel(request),
        'User approval request rejected successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error rejecting user approval request');
      handleApprovalAwareError(error, res, 'Failed to reject user approval request');
    }
  }

  /**
   * Method to update the status of a user.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated user or pending approval information
   */
  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const result = await userService.updateStatus(Number(id), status, toApprovalActor(req));
      if (!result) {
        res.sendNotFound(`User with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.USER,
        entityId: Number(id),
        pendingMessage: 'User status update submitted for approval',
        onApplied: (user) =>
          res.sendSuccess(UserResponseDTO.fromModel(user), 'User status updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error }, 'Error in updateStatus user controller');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to update user status');
    }
  }

  /**
   * Method to export users to an Excel file with optional filtering and sorting.
   *
   * @param req
   * @param res
   *
   * @returns Excel file containing the exported users
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,
        role_id,
        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await userService.exportToExcel(
        {
          search: search as string | undefined,
          status: status as string | undefined,
          roleId: role_id !== undefined ? Number(role_id) : undefined,
          sortBy: sortBy as string,
          sortOrder: sortOrder as 'ASC' | 'DESC',
        },
        toApprovalActor(req)
      );

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Export-Row-Count', String(rowCount));
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in exportExcel user controller');
      res.sendServerError(getErrorMessage(error) || 'Failed to export users');
    }
  }

  /**
   * Method to download a CSV or Excel import template for users.
   *
   * @param req
   * @param res
   *
   * @returns import template file as a download response
   */
  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
      const template = await userService.getImportTemplate(format);
      res.setHeader('Content-Type', template.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${template.filename}"`);
      res.send(template.buffer);
    } catch (error) {
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  /**
   * Method to import users from an uploaded CSV or Excel file.
   *
   * @param req
   * @param res
   *
   * @returns object containing import result counts and errors
   */
  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.file?.buffer) return void res.sendBadRequest('Import file is required (field name: file)');
      const result = await userService.importFromFile(
        req.file.buffer, req.file.originalname || 'import.csv', toApprovalActor(req)
      );
      res.sendSuccess(result, 'User import completed');
    } catch (error) {
      const message = getErrorMessage(error) || 'Failed to import users';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) return void res.sendBadRequest(message);
      res.sendServerError(message);
    }
  }
}

export default new UserController();
