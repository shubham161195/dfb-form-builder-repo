
import { logger } from '@config/logger';
import { ProductSkuResponseDTO, ProductSkuSummaryDTO } from '@dtos/product-sku.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import productSkuService from '@services/product-sku.service';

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
 * ProductSku Controller
 * Handles HTTP requests for productSku operations
 */
class ProductSkuController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { sku_name, sku_id, category, details, start_date, end_date, size_variant, recipe_name, base_price, store_availability, status } = req.body;


      const result = await productSkuService.create(
        {
          sku_name,
          sku_id,
          category,
          details,
          start_date,
          end_date,
          size_variant,
          recipe_name,
          base_price,
          store_availability,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.PRODUCT_SKU,
        pendingMessage: 'ProductSku creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(ProductSkuResponseDTO.fromModel(record), 'ProductSku created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create productSku controller:');

      handleApprovalAwareError(error, res, 'Failed to create productSku');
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

        sort_by: sortBy = 'sku_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await productSkuService.findAll({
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
          data: ProductSkuResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'ProductSkus retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll productSkus controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve productSkus');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await productSkuService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`ProductSku with id ${id} not found`);
        return;
      }

      res.sendSuccess(ProductSkuResponseDTO.fromModel(record), 'ProductSku retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById productSku controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve productSku');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { sku_name, sku_id, category, details, start_date, end_date, size_variant, recipe_name, base_price, store_availability, status } = req.body;


      const result = await productSkuService.update(
        Number(id),
        {
          sku_name,
          sku_id,
          category,
          details,
          start_date,
          end_date,
          size_variant,
          recipe_name,
          base_price,
          store_availability,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`ProductSku with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.PRODUCT_SKU,
        entityId: Number(id),
        pendingMessage: 'ProductSku update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(ProductSkuResponseDTO.fromModel(record), 'ProductSku updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update productSku controller:');

      handleApprovalAwareError(error, res, 'Failed to update productSku');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await productSkuService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`ProductSku with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.PRODUCT_SKU,
        entityId: Number(id),
        pendingMessage: 'ProductSku deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'ProductSku deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete productSku controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete productSku');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'sku_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await productSkuService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: ProductSkuSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active productSkus retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive productSkus controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active productSkus');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'sku_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await productSkuService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel productSku controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export productSkus');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await productSkuService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate productSku controller:');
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

      const result = await productSkuService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'ProductSku import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile productSku controller:');
      const message = getErrorMessage(error) || 'Failed to import productSkus';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, productSkuService.approveApprovalRequest.bind(productSkuService), {
      findEntity: (entityId) => productSkuService.findById(entityId),
      toEntityDto: (record) => ProductSkuResponseDTO.fromModel(record),
      successApproveMessage: 'ProductSku approval request approved successfully',
      successRejectMessage: 'ProductSku approval request rejected successfully',
      failureApproveMessage: 'Failed to approve productSku approval request',
      failureRejectMessage: 'Failed to reject productSku approval request',
      errorApproveLog: 'Error approving productSku approval request',
      errorRejectLog: 'Error rejecting productSku approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, productSkuService.rejectApprovalRequest.bind(productSkuService), {
      successRejectMessage: 'ProductSku approval request rejected successfully',
      failureRejectMessage: 'Failed to reject productSku approval request',
      errorRejectLog: 'Error rejecting productSku approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await productSkuService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`ProductSku with id ${id} not found`);
        return;
      }

      res.sendSuccess(ProductSkuResponseDTO.fromModel(record), 'ProductSku status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus productSku controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update productSku status');
    }
  }
}

export default new ProductSkuController();
