
import { logger } from '@config/logger';
import { StockOrderResponseDTO, StockOrderSummaryDTO } from '@dtos/stock-order.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import stockOrderService from '@services/stock-order.service';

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
 * StockOrder Controller
 * Handles HTTP requests for stockOrder operations
 */
class StockOrderController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { order_id, store_name, item_name, quantity, item_price, order_status, payment_method, reorder_level, expiry_date, status } = req.body;


      const result = await stockOrderService.create(
        {
          order_id,
          store_name,
          item_name,
          quantity,
          item_price,
          order_status,
          payment_method,
          reorder_level,
          expiry_date,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STOCK_ORDER,
        pendingMessage: 'StockOrder creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(StockOrderResponseDTO.fromModel(record), 'StockOrder created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create stockOrder controller:');

      handleApprovalAwareError(error, res, 'Failed to create stockOrder');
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

        sort_by: sortBy = 'order_id',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await stockOrderService.findAll({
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
          data: StockOrderResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'StockOrders retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll stockOrders controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve stockOrders');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await stockOrderService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`StockOrder with id ${id} not found`);
        return;
      }

      res.sendSuccess(StockOrderResponseDTO.fromModel(record), 'StockOrder retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById stockOrder controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve stockOrder');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { order_id, store_name, item_name, quantity, item_price, order_status, payment_method, reorder_level, expiry_date, status } = req.body;


      const result = await stockOrderService.update(
        Number(id),
        {
          order_id,
          store_name,
          item_name,
          quantity,
          item_price,
          order_status,
          payment_method,
          reorder_level,
          expiry_date,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`StockOrder with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STOCK_ORDER,
        entityId: Number(id),
        pendingMessage: 'StockOrder update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(StockOrderResponseDTO.fromModel(record), 'StockOrder updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update stockOrder controller:');

      handleApprovalAwareError(error, res, 'Failed to update stockOrder');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await stockOrderService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`StockOrder with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STOCK_ORDER,
        entityId: Number(id),
        pendingMessage: 'StockOrder deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'StockOrder deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete stockOrder controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete stockOrder');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'order_id',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await stockOrderService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: StockOrderSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active stockOrders retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive stockOrders controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active stockOrders');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'order_id',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await stockOrderService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel stockOrder controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export stockOrders');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await stockOrderService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate stockOrder controller:');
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

      const result = await stockOrderService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'StockOrder import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile stockOrder controller:');
      const message = getErrorMessage(error) || 'Failed to import stockOrders';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, stockOrderService.approveApprovalRequest.bind(stockOrderService), {
      findEntity: (entityId) => stockOrderService.findById(entityId),
      toEntityDto: (record) => StockOrderResponseDTO.fromModel(record),
      successApproveMessage: 'StockOrder approval request approved successfully',
      successRejectMessage: 'StockOrder approval request rejected successfully',
      failureApproveMessage: 'Failed to approve stockOrder approval request',
      failureRejectMessage: 'Failed to reject stockOrder approval request',
      errorApproveLog: 'Error approving stockOrder approval request',
      errorRejectLog: 'Error rejecting stockOrder approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, stockOrderService.rejectApprovalRequest.bind(stockOrderService), {
      successRejectMessage: 'StockOrder approval request rejected successfully',
      failureRejectMessage: 'Failed to reject stockOrder approval request',
      errorRejectLog: 'Error rejecting stockOrder approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await stockOrderService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`StockOrder with id ${id} not found`);
        return;
      }

      res.sendSuccess(StockOrderResponseDTO.fromModel(record), 'StockOrder status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus stockOrder controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update stockOrder status');
    }
  }
}

export default new StockOrderController();
