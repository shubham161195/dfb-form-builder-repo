
import { logger } from '@config/logger';
import { OpsReportResponseDTO, OpsReportSummaryDTO } from '@dtos/ops-report.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import opsReportService from '@services/ops-report.service';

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
 * OpsReport Controller
 * Handles HTTP requests for opsReport operations
 */
class OpsReportController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { report_name, store_name, period, prepared_by, summary, status } = req.body;


      const result = await opsReportService.create(
        {
          report_name,
          store_name,
          period,
          prepared_by,
          summary,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.OPS_REPORT,
        pendingMessage: 'OpsReport creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(OpsReportResponseDTO.fromModel(record), 'OpsReport created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create opsReport controller:');

      handleApprovalAwareError(error, res, 'Failed to create opsReport');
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

      const result = await opsReportService.findAll({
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
          data: OpsReportResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'OpsReports retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll opsReports controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve opsReports');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await opsReportService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`OpsReport with id ${id} not found`);
        return;
      }

      res.sendSuccess(OpsReportResponseDTO.fromModel(record), 'OpsReport retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById opsReport controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve opsReport');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { report_name, store_name, period, prepared_by, summary, status } = req.body;


      const result = await opsReportService.update(
        Number(id),
        {
          report_name,
          store_name,
          period,
          prepared_by,
          summary,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`OpsReport with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.OPS_REPORT,
        entityId: Number(id),
        pendingMessage: 'OpsReport update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(OpsReportResponseDTO.fromModel(record), 'OpsReport updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update opsReport controller:');

      handleApprovalAwareError(error, res, 'Failed to update opsReport');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await opsReportService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`OpsReport with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.OPS_REPORT,
        entityId: Number(id),
        pendingMessage: 'OpsReport deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'OpsReport deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete opsReport controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete opsReport');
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

      const result = await opsReportService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: OpsReportSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active opsReports retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive opsReports controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active opsReports');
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

      const { buffer, filename, rowCount } = await opsReportService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel opsReport controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export opsReports');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await opsReportService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate opsReport controller:');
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

      const result = await opsReportService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'OpsReport import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile opsReport controller:');
      const message = getErrorMessage(error) || 'Failed to import opsReports';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, opsReportService.approveApprovalRequest.bind(opsReportService), {
      findEntity: (entityId) => opsReportService.findById(entityId),
      toEntityDto: (record) => OpsReportResponseDTO.fromModel(record),
      successApproveMessage: 'OpsReport approval request approved successfully',
      successRejectMessage: 'OpsReport approval request rejected successfully',
      failureApproveMessage: 'Failed to approve opsReport approval request',
      failureRejectMessage: 'Failed to reject opsReport approval request',
      errorApproveLog: 'Error approving opsReport approval request',
      errorRejectLog: 'Error rejecting opsReport approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, opsReportService.rejectApprovalRequest.bind(opsReportService), {
      successRejectMessage: 'OpsReport approval request rejected successfully',
      failureRejectMessage: 'Failed to reject opsReport approval request',
      errorRejectLog: 'Error rejecting opsReport approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await opsReportService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`OpsReport with id ${id} not found`);
        return;
      }

      res.sendSuccess(OpsReportResponseDTO.fromModel(record), 'OpsReport status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus opsReport controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update opsReport status');
    }
  }
}

export default new OpsReportController();
