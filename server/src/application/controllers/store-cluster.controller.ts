
import { logger } from '@config/logger';
import { StoreClusterResponseDTO, StoreClusterSummaryDTO } from '@dtos/store-cluster.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import storeClusterService from '@services/store-cluster.service';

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
 * StoreCluster Controller
 * Handles HTTP requests for storeCluster operations
 */
class StoreClusterController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { cluster_name, cluster_id, store_name, pricing_group, menu_mapping, cluster_state, status } = req.body;


      const result = await storeClusterService.create(
        {
          cluster_name,
          cluster_id,
          store_name,
          pricing_group,
          menu_mapping,
          cluster_state,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_CLUSTER,
        pendingMessage: 'StoreCluster creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(StoreClusterResponseDTO.fromModel(record), 'StoreCluster created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create storeCluster controller:');

      handleApprovalAwareError(error, res, 'Failed to create storeCluster');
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

        sort_by: sortBy = 'cluster_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await storeClusterService.findAll({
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
          data: StoreClusterResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'StoreClusters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll storeClusters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeClusters');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await storeClusterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`StoreCluster with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreClusterResponseDTO.fromModel(record), 'StoreCluster retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById storeCluster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeCluster');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { cluster_name, cluster_id, store_name, pricing_group, menu_mapping, cluster_state, status } = req.body;


      const result = await storeClusterService.update(
        Number(id),
        {
          cluster_name,
          cluster_id,
          store_name,
          pricing_group,
          menu_mapping,
          cluster_state,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`StoreCluster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_CLUSTER,
        entityId: Number(id),
        pendingMessage: 'StoreCluster update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(StoreClusterResponseDTO.fromModel(record), 'StoreCluster updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update storeCluster controller:');

      handleApprovalAwareError(error, res, 'Failed to update storeCluster');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await storeClusterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`StoreCluster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_CLUSTER,
        entityId: Number(id),
        pendingMessage: 'StoreCluster deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'StoreCluster deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete storeCluster controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete storeCluster');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'cluster_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await storeClusterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: StoreClusterSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active storeClusters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive storeClusters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active storeClusters');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'cluster_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await storeClusterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel storeCluster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export storeClusters');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await storeClusterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate storeCluster controller:');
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

      const result = await storeClusterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'StoreCluster import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile storeCluster controller:');
      const message = getErrorMessage(error) || 'Failed to import storeClusters';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, storeClusterService.approveApprovalRequest.bind(storeClusterService), {
      findEntity: (entityId) => storeClusterService.findById(entityId),
      toEntityDto: (record) => StoreClusterResponseDTO.fromModel(record),
      successApproveMessage: 'StoreCluster approval request approved successfully',
      successRejectMessage: 'StoreCluster approval request rejected successfully',
      failureApproveMessage: 'Failed to approve storeCluster approval request',
      failureRejectMessage: 'Failed to reject storeCluster approval request',
      errorApproveLog: 'Error approving storeCluster approval request',
      errorRejectLog: 'Error rejecting storeCluster approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, storeClusterService.rejectApprovalRequest.bind(storeClusterService), {
      successRejectMessage: 'StoreCluster approval request rejected successfully',
      failureRejectMessage: 'Failed to reject storeCluster approval request',
      errorRejectLog: 'Error rejecting storeCluster approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await storeClusterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`StoreCluster with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreClusterResponseDTO.fromModel(record), 'StoreCluster status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus storeCluster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update storeCluster status');
    }
  }
}

export default new StoreClusterController();
