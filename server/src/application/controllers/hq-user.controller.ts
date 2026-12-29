
import { logger } from '@config/logger';
import { HqUserResponseDTO, HqUserSummaryDTO } from '@dtos/hq-user.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import hqUserService from '@services/hq-user.service';

import { Response } from 'express';
import {
  handleApprovalAwareError,
  handleEntityApprovalApprove,
  handleEntityApprovalReject,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { isAlreadyInactiveError } from '@application/helpers/status.helper';


/**
 * HqUser Controller
 * Handles HTTP requests for hqUser operations
 */
class HqUserController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { full_name, email, phone, role_name, region, store_name, audit_notes, status } = req.body;


      const result = await hqUserService.create(
        {
          full_name,
          email,
          phone,
          role_name,
          region,
          store_name,
          audit_notes,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.HQ_USER,
        pendingMessage: 'HqUser creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(HqUserResponseDTO.fromModel(record), 'HqUser created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create hqUser controller:');

      handleApprovalAwareError(error, res, 'Failed to create hqUser');
    }
  }

  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        status,

        sort_by: sortBy = 'full_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await hqUserService.findAll({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string,
        status: status as 'active' | 'inactive',

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
        includeApproval: include_approval !== 'false',
        skipCache: refresh === 'true' || refresh === '1',
      });

      res.sendSuccess(
        {
          data: HqUserResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'HqUsers retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll hqUsers controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve hqUsers');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await hqUserService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`HqUser with id ${id} not found`);
        return;
      }

      res.sendSuccess(HqUserResponseDTO.fromModel(record), 'HqUser retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById hqUser controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve hqUser');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { full_name, email, phone, role_name, region, store_name, audit_notes, status } = req.body;


      const result = await hqUserService.update(
        Number(id),
        {
          full_name,
          email,
          phone,
          role_name,
          region,
          store_name,
          audit_notes,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`HqUser with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.HQ_USER,
        entityId: Number(id),
        pendingMessage: 'HqUser update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(HqUserResponseDTO.fromModel(record), 'HqUser updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update hqUser controller:');

      handleApprovalAwareError(error, res, 'Failed to update hqUser');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await hqUserService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`HqUser with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.HQ_USER,
        entityId: Number(id),
        pendingMessage: 'HqUser deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'HqUser deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete hqUser controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete hqUser');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'full_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await hqUserService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: HqUserSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active hqUsers retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive hqUsers controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active hqUsers');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'full_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await hqUserService.exportToExcel({
        search: search as string | undefined,
        status: status as 'active' | 'inactive' | undefined,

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
      logger.error({ error: error }, 'Error in exportExcel hqUser controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export hqUsers');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await hqUserService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate hqUser controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const file = req.file;
      if (!file?.buffer) {
        res.sendBadRequest('Import file is required (field name: file)');
        return;
      }

      const result = await hqUserService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'HqUser import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile hqUser controller:');
      const message = getErrorMessage(error) || 'Failed to import hqUsers';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, hqUserService.approveApprovalRequest.bind(hqUserService), {
      findEntity: (entityId) => hqUserService.findById(entityId),
      toEntityDto: (record) => HqUserResponseDTO.fromModel(record),
      successApproveMessage: 'HqUser approval request approved successfully',
      successRejectMessage: 'HqUser approval request rejected successfully',
      failureApproveMessage: 'Failed to approve hqUser approval request',
      failureRejectMessage: 'Failed to reject hqUser approval request',
      errorApproveLog: 'Error approving hqUser approval request',
      errorRejectLog: 'Error rejecting hqUser approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, hqUserService.rejectApprovalRequest.bind(hqUserService), {
      successRejectMessage: 'HqUser approval request rejected successfully',
      failureRejectMessage: 'Failed to reject hqUser approval request',
      errorRejectLog: 'Error rejecting hqUser approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await hqUserService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`HqUser with id ${id} not found`);
        return;
      }

      res.sendSuccess(HqUserResponseDTO.fromModel(record), 'HqUser status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus hqUser controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update hqUser status');
    }
  }
}

export default new HqUserController();
