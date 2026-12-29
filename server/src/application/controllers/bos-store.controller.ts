
import { logger } from '@config/logger';
import { BosStoreResponseDTO, BosStoreSummaryDTO } from '@dtos/bos-store.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import bosStoreService from '@services/bos-store.service';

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
 * BosStore Controller
 * Handles HTTP requests for bosStore operations
 */
class BosStoreController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { store_name, store_id, delivery_enabled, kiosk_enabled, staff_count, local_vendor, stock_alert, status } = req.body;


      const result = await bosStoreService.create(
        {
          store_name,
          store_id,
          delivery_enabled,
          kiosk_enabled,
          staff_count,
          local_vendor,
          stock_alert,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BOS_STORE,
        pendingMessage: 'BosStore creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(BosStoreResponseDTO.fromModel(record), 'BosStore created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create bosStore controller:');

      handleApprovalAwareError(error, res, 'Failed to create bosStore');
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

        sort_by: sortBy = 'store_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await bosStoreService.findAll({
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
          data: BosStoreResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'BosStores retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll bosStores controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve bosStores');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await bosStoreService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`BosStore with id ${id} not found`);
        return;
      }

      res.sendSuccess(BosStoreResponseDTO.fromModel(record), 'BosStore retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById bosStore controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve bosStore');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { store_name, store_id, delivery_enabled, kiosk_enabled, staff_count, local_vendor, stock_alert, status } = req.body;


      const result = await bosStoreService.update(
        Number(id),
        {
          store_name,
          store_id,
          delivery_enabled,
          kiosk_enabled,
          staff_count,
          local_vendor,
          stock_alert,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`BosStore with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BOS_STORE,
        entityId: Number(id),
        pendingMessage: 'BosStore update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(BosStoreResponseDTO.fromModel(record), 'BosStore updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update bosStore controller:');

      handleApprovalAwareError(error, res, 'Failed to update bosStore');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await bosStoreService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`BosStore with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BOS_STORE,
        entityId: Number(id),
        pendingMessage: 'BosStore deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'BosStore deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete bosStore controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete bosStore');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'store_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await bosStoreService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: BosStoreSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active bosStores retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive bosStores controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active bosStores');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'store_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await bosStoreService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel bosStore controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export bosStores');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await bosStoreService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate bosStore controller:');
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

      const result = await bosStoreService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'BosStore import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile bosStore controller:');
      const message = getErrorMessage(error) || 'Failed to import bosStores';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, bosStoreService.approveApprovalRequest.bind(bosStoreService), {
      findEntity: (entityId) => bosStoreService.findById(entityId),
      toEntityDto: (record) => BosStoreResponseDTO.fromModel(record),
      successApproveMessage: 'BosStore approval request approved successfully',
      successRejectMessage: 'BosStore approval request rejected successfully',
      failureApproveMessage: 'Failed to approve bosStore approval request',
      failureRejectMessage: 'Failed to reject bosStore approval request',
      errorApproveLog: 'Error approving bosStore approval request',
      errorRejectLog: 'Error rejecting bosStore approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, bosStoreService.rejectApprovalRequest.bind(bosStoreService), {
      successRejectMessage: 'BosStore approval request rejected successfully',
      failureRejectMessage: 'Failed to reject bosStore approval request',
      errorRejectLog: 'Error rejecting bosStore approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await bosStoreService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`BosStore with id ${id} not found`);
        return;
      }

      res.sendSuccess(BosStoreResponseDTO.fromModel(record), 'BosStore status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus bosStore controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update bosStore status');
    }
  }
}

export default new BosStoreController();
