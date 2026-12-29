
import { logger } from '@config/logger';
import { RoTypesResponseDTO, RoTypesSummaryDTO } from '@dtos/ro-types.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import roTypesService from '@services/ro-types.service';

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
 * RoTypes Controller
 * Handles HTTP requests for ro_types operations
 */
class RoTypesController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { name, status } = req.body;


      const exists = await roTypesService.isNameExists(name);
      if (exists) {
        res.sendConflict(`RoTypes with name '${name}' already exists`);
        return;
      }


      const result = await roTypesService.create(
        {
          name,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.RO_TYPES,
        pendingMessage: 'RoTypes creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(RoTypesResponseDTO.fromModel(record), 'RoTypes created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create ro_types controller:');

      handleApprovalAwareError(error, res, 'Failed to create ro_types');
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

        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await roTypesService.findAll({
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
          data: RoTypesResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Ro_types retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll ro_types controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve ro_types');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await roTypesService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`RoTypes with id ${id} not found`);
        return;
      }

      res.sendSuccess(RoTypesResponseDTO.fromModel(record), 'RoTypes retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById ro_types controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve ro_types');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { name, status } = req.body;


      if (name) {
        const exists = await roTypesService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`RoTypes with name '${name}' already exists`);
          return;
        }
      }


      const result = await roTypesService.update(
        Number(id),
        {
          name,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`RoTypes with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.RO_TYPES,
        entityId: Number(id),
        pendingMessage: 'RoTypes update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(RoTypesResponseDTO.fromModel(record), 'RoTypes updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update ro_types controller:');

      handleApprovalAwareError(error, res, 'Failed to update ro_types');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await roTypesService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`RoTypes with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.RO_TYPES,
        entityId: Number(id),
        pendingMessage: 'RoTypes deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'RoTypes deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete ro_types controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete ro_types');
    }
  }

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

      const result = await roTypesService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: RoTypesSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active ro_types retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive ro_types controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active ro_types');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await roTypesService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel ro_types controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export ro_types');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await roTypesService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate ro_types controller:');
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

      const result = await roTypesService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'RoTypes import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile ro_types controller:');
      const message = getErrorMessage(error) || 'Failed to import ro_types';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, roTypesService.approveApprovalRequest.bind(roTypesService), {
      findEntity: (entityId) => roTypesService.findById(entityId),
      toEntityDto: (record) => RoTypesResponseDTO.fromModel(record),
      successApproveMessage: 'RoTypes approval request approved successfully',
      successRejectMessage: 'RoTypes approval request rejected successfully',
      failureApproveMessage: 'Failed to approve ro_types approval request',
      failureRejectMessage: 'Failed to reject ro_types approval request',
      errorApproveLog: 'Error approving ro_types approval request',
      errorRejectLog: 'Error rejecting ro_types approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, roTypesService.rejectApprovalRequest.bind(roTypesService), {
      successRejectMessage: 'RoTypes approval request rejected successfully',
      failureRejectMessage: 'Failed to reject ro_types approval request',
      errorRejectLog: 'Error rejecting ro_types approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await roTypesService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`RoTypes with id ${id} not found`);
        return;
      }

      res.sendSuccess(RoTypesResponseDTO.fromModel(record), 'RoTypes status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus ro_types controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update ro_types status');
    }
  }
}

export default new RoTypesController();
