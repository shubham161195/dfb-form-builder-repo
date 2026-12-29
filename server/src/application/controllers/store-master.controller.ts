
import { logger } from '@config/logger';
import { StoreMasterResponseDTO, StoreMasterSummaryDTO } from '@dtos/store-master.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import storeMasterService from '@services/store-master.service';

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
 * StoreMaster Controller
 * Handles HTTP requests for storeMaster operations
 */
class StoreMasterController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { bl_code, pincode } = req.body;


      const exists = await storeMasterService.isCodeExists(bl_code);
      if (exists) {
        res.sendConflict(`StoreMaster with bl code '${bl_code}' already exists`);
        return;
      }


      const result = await storeMasterService.create(
        {
          ...req.body,
          bl_code: typeof bl_code === 'string' ? bl_code.toUpperCase() : bl_code,
          pincode: typeof pincode === 'string' ? pincode.toUpperCase() : pincode,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_MASTER,
        pendingMessage: 'StoreMaster creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(StoreMasterResponseDTO.fromModel(record), 'StoreMaster created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create storeMaster controller:');

      handleApprovalAwareError(error, res, 'Failed to create storeMaster');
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

        sort_by: sortBy = 'store_type',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await storeMasterService.findAll({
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
          data: StoreMasterResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'StoreMasters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll storeMasters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeMasters');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await storeMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`StoreMaster with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreMasterResponseDTO.fromModel(record), 'StoreMaster retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById storeMaster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeMaster');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { bl_code, pincode } = req.body;


      if (bl_code) {
        const exists = await storeMasterService.isCodeExists(bl_code, Number(id));
        if (exists) {
          res.sendConflict(`StoreMaster with bl code '${bl_code}' already exists`);
          return;
        }
      }


      const result = await storeMasterService.update(
        Number(id),
        {
          ...req.body,
          bl_code: typeof bl_code === 'string' ? bl_code.toUpperCase() : bl_code,
          pincode: typeof pincode === 'string' ? pincode.toUpperCase() : pincode,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`StoreMaster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_MASTER,
        entityId: Number(id),
        pendingMessage: 'StoreMaster update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(StoreMasterResponseDTO.fromModel(record), 'StoreMaster updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update storeMaster controller:');

      handleApprovalAwareError(error, res, 'Failed to update storeMaster');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await storeMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`StoreMaster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_MASTER,
        entityId: Number(id),
        pendingMessage: 'StoreMaster deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'StoreMaster deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete storeMaster controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete storeMaster');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'store_type',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await storeMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: StoreMasterSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active storeMasters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive storeMasters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active storeMasters');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'store_type',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await storeMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel storeMaster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export storeMasters');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await storeMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate storeMaster controller:');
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

      const result = await storeMasterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'StoreMaster import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile storeMaster controller:');
      const message = getErrorMessage(error) || 'Failed to import storeMasters';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, storeMasterService.approveApprovalRequest.bind(storeMasterService), {
      findEntity: (entityId) => storeMasterService.findById(entityId),
      toEntityDto: (record) => StoreMasterResponseDTO.fromModel(record),
      successApproveMessage: 'StoreMaster approval request approved successfully',
      successRejectMessage: 'StoreMaster approval request rejected successfully',
      failureApproveMessage: 'Failed to approve storeMaster approval request',
      failureRejectMessage: 'Failed to reject storeMaster approval request',
      errorApproveLog: 'Error approving storeMaster approval request',
      errorRejectLog: 'Error rejecting storeMaster approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, storeMasterService.rejectApprovalRequest.bind(storeMasterService), {
      successRejectMessage: 'StoreMaster approval request rejected successfully',
      failureRejectMessage: 'Failed to reject storeMaster approval request',
      errorRejectLog: 'Error rejecting storeMaster approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await storeMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`StoreMaster with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreMasterResponseDTO.fromModel(record), 'StoreMaster status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus storeMaster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update storeMaster status');
    }
  }
}

export default new StoreMasterController();
