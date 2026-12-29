
import { logger } from '@config/logger';
import { SkuResponseDTO, SkuSummaryDTO } from '@dtos/sku.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import skuMasterService from '@services/sku-master.service';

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
 * Sku Controller
 * Handles HTTP requests for sku operations
 */
class SkuMasterController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        name,
        default_recipe_id,
        description,
        image_id1,
        image_id2,
        image_id3,
        sku_type,
        status,
        version,
        recipe_name,
        recipe_preparation,
      } = req.body;


      const exists = await skuMasterService.isNameExists(name);
      if (exists) {
        res.sendConflict(`Sku with name '${name}' already exists`);
        return;
      }


      const result = await skuMasterService.create(
        {
          name,
          default_recipe_id,
          description,
          image_id1,
          image_id2,
          image_id3,
          sku_type,
          status,
          version,
          recipe_name,
          recipe_preparation,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SKU,
        pendingMessage: 'Sku creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(SkuResponseDTO.fromModel(record), 'Sku created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create sku controller:');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to create sku');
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

      const result = await skuMasterService.findAll({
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
          data: SkuResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Skus retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll skus controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve skus');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await skuMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`Sku with id ${id} not found`);
        return;
      }

      res.sendSuccess(SkuResponseDTO.fromModel(record), 'Sku retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById sku controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve sku');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const {
        name,
        default_recipe_id,
        description,
        image_id1,
        image_id2,
        image_id3,
        sku_type,
        status,
        recipe_id,
        version,
        recipe_name,
        recipe_preparation,
        recipe_status,
      } = req.body;


      if (name) {
        const exists = await skuMasterService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`Sku with name '${name}' already exists`);
          return;
        }
      }


      const result = await skuMasterService.update(
        Number(id),
        {
          name,
          default_recipe_id,
          description,
          image_id1,
          image_id2,
          image_id3,
          sku_type,
          status,
          recipe_id,
          version,
          recipe_name,
          recipe_preparation,
          recipe_status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`Sku with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SKU,
        entityId: Number(id),
        pendingMessage: 'Sku update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(SkuResponseDTO.fromModel(record), 'Sku updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update sku controller:');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to update sku');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await skuMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`Sku with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SKU,
        entityId: Number(id),
        pendingMessage: 'Sku deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'Sku deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete sku controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete sku');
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

      const result = await skuMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: SkuSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active skus retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive skus controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active skus');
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

      const { buffer, filename, rowCount } = await skuMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel sku controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export skus');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await skuMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate sku controller:');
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

      const result = await skuMasterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'Sku import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile sku controller:');
      const message = getErrorMessage(error) || 'Failed to import skus';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, skuMasterService.approveApprovalRequest.bind(skuMasterService), {
      findEntity: (entityId) => skuMasterService.findById(entityId),
      toEntityDto: (record) => SkuResponseDTO.fromModel(record),
      successApproveMessage: 'Sku approval request approved successfully',
      successRejectMessage: 'Sku approval request rejected successfully',
      failureApproveMessage: 'Failed to approve sku approval request',
      failureRejectMessage: 'Failed to reject sku approval request',
      errorApproveLog: 'Error approving sku approval request',
      errorRejectLog: 'Error rejecting sku approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, skuMasterService.rejectApprovalRequest.bind(skuMasterService), {
      successRejectMessage: 'Sku approval request rejected successfully',
      failureRejectMessage: 'Failed to reject sku approval request',
      errorRejectLog: 'Error rejecting sku approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await skuMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`Sku with id ${id} not found`);
        return;
      }

      res.sendSuccess(SkuResponseDTO.fromModel(record), 'Sku status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus sku controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update sku status');
    }
  }
}

export default new SkuMasterController();
