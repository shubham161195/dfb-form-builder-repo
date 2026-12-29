
import { logger } from '@config/logger';
import { PricePlanResponseDTO, PricePlanSummaryDTO } from '@dtos/price-plan.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import pricePlanService from '@services/price-plan.service';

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
 * PricePlan Controller
 * Handles HTTP requests for pricePlan operations
 */
class PricePlanController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { sku_name, cluster_name, base_price, channel, region, store_name, promo_price, start_date, end_date, status } = req.body;


      const result = await pricePlanService.create(
        {
          sku_name,
          cluster_name,
          base_price,
          channel,
          region,
          store_name,
          promo_price,
          start_date,
          end_date,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.PRICE_PLAN,
        pendingMessage: 'PricePlan creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(PricePlanResponseDTO.fromModel(record), 'PricePlan created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create pricePlan controller:');

      handleApprovalAwareError(error, res, 'Failed to create pricePlan');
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

      const result = await pricePlanService.findAll({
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
          data: PricePlanResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'PricePlans retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll pricePlans controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve pricePlans');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await pricePlanService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`PricePlan with id ${id} not found`);
        return;
      }

      res.sendSuccess(PricePlanResponseDTO.fromModel(record), 'PricePlan retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById pricePlan controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve pricePlan');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { sku_name, cluster_name, base_price, channel, region, store_name, promo_price, start_date, end_date, status } = req.body;


      const result = await pricePlanService.update(
        Number(id),
        {
          sku_name,
          cluster_name,
          base_price,
          channel,
          region,
          store_name,
          promo_price,
          start_date,
          end_date,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`PricePlan with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.PRICE_PLAN,
        entityId: Number(id),
        pendingMessage: 'PricePlan update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(PricePlanResponseDTO.fromModel(record), 'PricePlan updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update pricePlan controller:');

      handleApprovalAwareError(error, res, 'Failed to update pricePlan');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await pricePlanService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`PricePlan with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.PRICE_PLAN,
        entityId: Number(id),
        pendingMessage: 'PricePlan deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'PricePlan deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete pricePlan controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete pricePlan');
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

      const result = await pricePlanService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: PricePlanSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active pricePlans retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive pricePlans controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active pricePlans');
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

      const { buffer, filename, rowCount } = await pricePlanService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel pricePlan controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export pricePlans');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await pricePlanService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate pricePlan controller:');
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

      const result = await pricePlanService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'PricePlan import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile pricePlan controller:');
      const message = getErrorMessage(error) || 'Failed to import pricePlans';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, pricePlanService.approveApprovalRequest.bind(pricePlanService), {
      findEntity: (entityId) => pricePlanService.findById(entityId),
      toEntityDto: (record) => PricePlanResponseDTO.fromModel(record),
      successApproveMessage: 'PricePlan approval request approved successfully',
      successRejectMessage: 'PricePlan approval request rejected successfully',
      failureApproveMessage: 'Failed to approve pricePlan approval request',
      failureRejectMessage: 'Failed to reject pricePlan approval request',
      errorApproveLog: 'Error approving pricePlan approval request',
      errorRejectLog: 'Error rejecting pricePlan approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, pricePlanService.rejectApprovalRequest.bind(pricePlanService), {
      successRejectMessage: 'PricePlan approval request rejected successfully',
      failureRejectMessage: 'Failed to reject pricePlan approval request',
      errorRejectLog: 'Error rejecting pricePlan approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await pricePlanService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`PricePlan with id ${id} not found`);
        return;
      }

      res.sendSuccess(PricePlanResponseDTO.fromModel(record), 'PricePlan status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus pricePlan controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update pricePlan status');
    }
  }
}

export default new PricePlanController();
