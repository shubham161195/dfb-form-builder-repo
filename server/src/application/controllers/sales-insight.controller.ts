
import { logger } from '@config/logger';
import { SalesInsightResponseDTO, SalesInsightSummaryDTO } from '@dtos/sales-insight.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import salesInsightService from '@services/sales-insight.service';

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
 * SalesInsight Controller
 * Handles HTTP requests for salesInsight operations
 */
class SalesInsightController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { report_name, store_name, product_name, period, sales_amount, mailer_note, status } = req.body;


      const result = await salesInsightService.create(
        {
          report_name,
          store_name,
          product_name,
          period,
          sales_amount,
          mailer_note,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SALES_INSIGHT,
        pendingMessage: 'SalesInsight creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(SalesInsightResponseDTO.fromModel(record), 'SalesInsight created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create salesInsight controller:');

      handleApprovalAwareError(error, res, 'Failed to create salesInsight');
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

        sort_by: sortBy = 'report_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await salesInsightService.findAll({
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
          data: SalesInsightResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'SalesInsights retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll salesInsights controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve salesInsights');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await salesInsightService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`SalesInsight with id ${id} not found`);
        return;
      }

      res.sendSuccess(SalesInsightResponseDTO.fromModel(record), 'SalesInsight retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById salesInsight controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve salesInsight');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { report_name, store_name, product_name, period, sales_amount, mailer_note, status } = req.body;


      const result = await salesInsightService.update(
        Number(id),
        {
          report_name,
          store_name,
          product_name,
          period,
          sales_amount,
          mailer_note,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`SalesInsight with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SALES_INSIGHT,
        entityId: Number(id),
        pendingMessage: 'SalesInsight update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(SalesInsightResponseDTO.fromModel(record), 'SalesInsight updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update salesInsight controller:');

      handleApprovalAwareError(error, res, 'Failed to update salesInsight');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await salesInsightService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`SalesInsight with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SALES_INSIGHT,
        entityId: Number(id),
        pendingMessage: 'SalesInsight deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'SalesInsight deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete salesInsight controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete salesInsight');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'report_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await salesInsightService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: SalesInsightSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active salesInsights retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive salesInsights controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active salesInsights');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'report_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await salesInsightService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel salesInsight controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export salesInsights');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await salesInsightService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate salesInsight controller:');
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

      const result = await salesInsightService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'SalesInsight import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile salesInsight controller:');
      const message = getErrorMessage(error) || 'Failed to import salesInsights';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, salesInsightService.approveApprovalRequest.bind(salesInsightService), {
      findEntity: (entityId) => salesInsightService.findById(entityId),
      toEntityDto: (record) => SalesInsightResponseDTO.fromModel(record),
      successApproveMessage: 'SalesInsight approval request approved successfully',
      successRejectMessage: 'SalesInsight approval request rejected successfully',
      failureApproveMessage: 'Failed to approve salesInsight approval request',
      failureRejectMessage: 'Failed to reject salesInsight approval request',
      errorApproveLog: 'Error approving salesInsight approval request',
      errorRejectLog: 'Error rejecting salesInsight approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, salesInsightService.rejectApprovalRequest.bind(salesInsightService), {
      successRejectMessage: 'SalesInsight approval request rejected successfully',
      failureRejectMessage: 'Failed to reject salesInsight approval request',
      errorRejectLog: 'Error rejecting salesInsight approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await salesInsightService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`SalesInsight with id ${id} not found`);
        return;
      }

      res.sendSuccess(SalesInsightResponseDTO.fromModel(record), 'SalesInsight status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus salesInsight controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update salesInsight status');
    }
  }
}

export default new SalesInsightController();
