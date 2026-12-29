
import { logger } from '@config/logger';
import { RoOwnershipTypeResponseDTO, RoOwnershipTypeSummaryDTO } from '@dtos/ro-ownership-type.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import roOwnershipTypeService from '@services/ro-ownership-type.service';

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
 * RoOwnershipType Controller
 * Handles HTTP requests for ro_ownership-type operations
 */
class RoOwnershipTypeController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { name, status } = req.body;


      const exists = await roOwnershipTypeService.isNameExists(name);
      if (exists) {
        res.sendConflict(`RoOwnershipType with name '${name}' already exists`);
        return;
      }


      const result = await roOwnershipTypeService.create(
        {
          name,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.RO_OWNERSHIP_TYPE,
        pendingMessage: 'RoOwnershipType creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(RoOwnershipTypeResponseDTO.fromModel(record), 'RoOwnershipType created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create ro_ownership-type controller:');

      handleApprovalAwareError(error, res, 'Failed to create ro_ownership-type');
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

      const result = await roOwnershipTypeService.findAll({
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
          data: RoOwnershipTypeResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Ro_ownership-types retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll ro_ownership-types controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve ro_ownership-types');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await roOwnershipTypeService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`RoOwnershipType with id ${id} not found`);
        return;
      }

      res.sendSuccess(RoOwnershipTypeResponseDTO.fromModel(record), 'RoOwnershipType retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById ro_ownership-type controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve ro_ownership-type');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { name, status } = req.body;


      if (name) {
        const exists = await roOwnershipTypeService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`RoOwnershipType with name '${name}' already exists`);
          return;
        }
      }


      const result = await roOwnershipTypeService.update(
        Number(id),
        {
          name,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`RoOwnershipType with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.RO_OWNERSHIP_TYPE,
        entityId: Number(id),
        pendingMessage: 'RoOwnershipType update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(RoOwnershipTypeResponseDTO.fromModel(record), 'RoOwnershipType updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update ro_ownership-type controller:');

      handleApprovalAwareError(error, res, 'Failed to update ro_ownership-type');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await roOwnershipTypeService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`RoOwnershipType with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.RO_OWNERSHIP_TYPE,
        entityId: Number(id),
        pendingMessage: 'RoOwnershipType deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'RoOwnershipType deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete ro_ownership-type controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete ro_ownership-type');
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

      const result = await roOwnershipTypeService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: RoOwnershipTypeSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active ro_ownership-types retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive ro_ownership-types controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active ro_ownership-types');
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

      const { buffer, filename, rowCount } = await roOwnershipTypeService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel ro_ownership-type controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export ro_ownership-types');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await roOwnershipTypeService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate ro_ownership-type controller:');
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

      const result = await roOwnershipTypeService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'RoOwnershipType import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile ro_ownership-type controller:');
      const message = getErrorMessage(error) || 'Failed to import ro_ownership-types';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, roOwnershipTypeService.approveApprovalRequest.bind(roOwnershipTypeService), {
      findEntity: (entityId) => roOwnershipTypeService.findById(entityId),
      toEntityDto: (record) => RoOwnershipTypeResponseDTO.fromModel(record),
      successApproveMessage: 'RoOwnershipType approval request approved successfully',
      successRejectMessage: 'RoOwnershipType approval request rejected successfully',
      failureApproveMessage: 'Failed to approve ro_ownership-type approval request',
      failureRejectMessage: 'Failed to reject ro_ownership-type approval request',
      errorApproveLog: 'Error approving ro_ownership-type approval request',
      errorRejectLog: 'Error rejecting ro_ownership-type approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, roOwnershipTypeService.rejectApprovalRequest.bind(roOwnershipTypeService), {
      successRejectMessage: 'RoOwnershipType approval request rejected successfully',
      failureRejectMessage: 'Failed to reject ro_ownership-type approval request',
      errorRejectLog: 'Error rejecting ro_ownership-type approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await roOwnershipTypeService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`RoOwnershipType with id ${id} not found`);
        return;
      }

      res.sendSuccess(RoOwnershipTypeResponseDTO.fromModel(record), 'RoOwnershipType status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus ro_ownership-type controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update ro_ownership-type status');
    }
  }
}

export default new RoOwnershipTypeController();
