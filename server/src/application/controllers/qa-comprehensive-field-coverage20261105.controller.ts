
import { logger } from '@config/logger';
import { QaComprehensiveFieldCoverage20261105ResponseDTO, QaComprehensiveFieldCoverage20261105SummaryDTO } from '@dtos/qa-comprehensive-field-coverage20261105.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import qaComprehensiveFieldCoverage20261105Service from '@services/qa-comprehensive-field-coverage20261105.service';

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
 * QaComprehensiveFieldCoverage20261105 Controller
 * Handles HTTP requests for qaComprehensiveFieldCoverage20261105 operations
 */
class QaComprehensiveFieldCoverage20261105Controller {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { state, district, city, full_name, contact_method, file_upload, theme_color, start_date, appointment, email_address, internal_token, billing_month, age, account_password, satisfaction, search_term, telephone, preferred_time, website, reporting_week, interests, multi_select, multi_image, multi_file, table, status } = req.body;


      const result = await qaComprehensiveFieldCoverage20261105Service.create(
        {
          state,
          district,
          city,
          full_name,
          contact_method,
          file_upload,
          theme_color,
          start_date,
          appointment,
          email_address,
          internal_token,
          billing_month,
          age,
          account_password,
          satisfaction,
          search_term,
          telephone,
          preferred_time,
          website,
          reporting_week,
          interests,
          multi_select,
          multi_image,
          multi_file,
          table,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
        pendingMessage: 'QaComprehensiveFieldCoverage20261105 creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(QaComprehensiveFieldCoverage20261105ResponseDTO.fromModel(record), 'QaComprehensiveFieldCoverage20261105 created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create qaComprehensiveFieldCoverage20261105 controller:');

      handleApprovalAwareError(error, res, 'Failed to create qaComprehensiveFieldCoverage20261105');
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

        sort_by: sortBy = 'state',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await qaComprehensiveFieldCoverage20261105Service.findAll({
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
          data: QaComprehensiveFieldCoverage20261105ResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'QaComprehensiveFieldCoverage20261105s retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll qaComprehensiveFieldCoverage20261105s controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve qaComprehensiveFieldCoverage20261105s');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await qaComprehensiveFieldCoverage20261105Service.findById(Number(id));

      if (!record) {
        res.sendNotFound(`QaComprehensiveFieldCoverage20261105 with id ${id} not found`);
        return;
      }

      res.sendSuccess(QaComprehensiveFieldCoverage20261105ResponseDTO.fromModel(record), 'QaComprehensiveFieldCoverage20261105 retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById qaComprehensiveFieldCoverage20261105 controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve qaComprehensiveFieldCoverage20261105');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { state, district, city, full_name, contact_method, file_upload, theme_color, start_date, appointment, email_address, internal_token, billing_month, age, account_password, satisfaction, search_term, telephone, preferred_time, website, reporting_week, interests, multi_select, multi_image, multi_file, table, status } = req.body;


      const result = await qaComprehensiveFieldCoverage20261105Service.update(
        Number(id),
        {
          state,
          district,
          city,
          full_name,
          contact_method,
          file_upload,
          theme_color,
          start_date,
          appointment,
          email_address,
          internal_token,
          billing_month,
          age,
          account_password,
          satisfaction,
          search_term,
          telephone,
          preferred_time,
          website,
          reporting_week,
          interests,
          multi_select,
          multi_image,
          multi_file,
          table,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`QaComprehensiveFieldCoverage20261105 with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
        entityId: Number(id),
        pendingMessage: 'QaComprehensiveFieldCoverage20261105 update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(QaComprehensiveFieldCoverage20261105ResponseDTO.fromModel(record), 'QaComprehensiveFieldCoverage20261105 updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update qaComprehensiveFieldCoverage20261105 controller:');

      handleApprovalAwareError(error, res, 'Failed to update qaComprehensiveFieldCoverage20261105');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await qaComprehensiveFieldCoverage20261105Service.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`QaComprehensiveFieldCoverage20261105 with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
        entityId: Number(id),
        pendingMessage: 'QaComprehensiveFieldCoverage20261105 deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'QaComprehensiveFieldCoverage20261105 deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete qaComprehensiveFieldCoverage20261105 controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete qaComprehensiveFieldCoverage20261105');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'state',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await qaComprehensiveFieldCoverage20261105Service.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: QaComprehensiveFieldCoverage20261105SummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active qaComprehensiveFieldCoverage20261105s retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive qaComprehensiveFieldCoverage20261105s controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active qaComprehensiveFieldCoverage20261105s');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'state',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await qaComprehensiveFieldCoverage20261105Service.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel qaComprehensiveFieldCoverage20261105 controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export qaComprehensiveFieldCoverage20261105s');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await qaComprehensiveFieldCoverage20261105Service.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate qaComprehensiveFieldCoverage20261105 controller:');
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

      const result = await qaComprehensiveFieldCoverage20261105Service.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'QaComprehensiveFieldCoverage20261105 import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile qaComprehensiveFieldCoverage20261105 controller:');
      const message = getErrorMessage(error) || 'Failed to import qaComprehensiveFieldCoverage20261105s';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, qaComprehensiveFieldCoverage20261105Service.approveApprovalRequest.bind(qaComprehensiveFieldCoverage20261105Service), {
      findEntity: (entityId) => qaComprehensiveFieldCoverage20261105Service.findById(entityId),
      toEntityDto: (record) => QaComprehensiveFieldCoverage20261105ResponseDTO.fromModel(record),
      successApproveMessage: 'QaComprehensiveFieldCoverage20261105 approval request approved successfully',
      successRejectMessage: 'QaComprehensiveFieldCoverage20261105 approval request rejected successfully',
      failureApproveMessage: 'Failed to approve qaComprehensiveFieldCoverage20261105 approval request',
      failureRejectMessage: 'Failed to reject qaComprehensiveFieldCoverage20261105 approval request',
      errorApproveLog: 'Error approving qaComprehensiveFieldCoverage20261105 approval request',
      errorRejectLog: 'Error rejecting qaComprehensiveFieldCoverage20261105 approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, qaComprehensiveFieldCoverage20261105Service.rejectApprovalRequest.bind(qaComprehensiveFieldCoverage20261105Service), {
      successRejectMessage: 'QaComprehensiveFieldCoverage20261105 approval request rejected successfully',
      failureRejectMessage: 'Failed to reject qaComprehensiveFieldCoverage20261105 approval request',
      errorRejectLog: 'Error rejecting qaComprehensiveFieldCoverage20261105 approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await qaComprehensiveFieldCoverage20261105Service.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`QaComprehensiveFieldCoverage20261105 with id ${id} not found`);
        return;
      }

      res.sendSuccess(QaComprehensiveFieldCoverage20261105ResponseDTO.fromModel(record), 'QaComprehensiveFieldCoverage20261105 status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus qaComprehensiveFieldCoverage20261105 controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update qaComprehensiveFieldCoverage20261105 status');
    }
  }
}

export default new QaComprehensiveFieldCoverage20261105Controller();
