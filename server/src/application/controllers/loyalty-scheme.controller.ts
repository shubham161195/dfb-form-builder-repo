
import { logger } from '@config/logger';
import { LoyaltySchemeResponseDTO, LoyaltySchemeSummaryDTO } from '@dtos/loyalty-scheme.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import loyaltySchemeService from '@services/loyalty-scheme.service';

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
 * LoyaltyScheme Controller
 * Handles HTTP requests for loyaltyScheme operations
 */
class LoyaltySchemeController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { customer_name, tier_name, email, phone, loyalty_number, points_per_hundred, spend_threshold, offer_name, city, start_date, end_date, status } = req.body;


      const result = await loyaltySchemeService.create(
        {
          customer_name,
          tier_name,
          email,
          phone,
          loyalty_number,
          points_per_hundred,
          spend_threshold,
          offer_name,
          city,
          start_date,
          end_date,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.LOYALTY_SCHEME,
        pendingMessage: 'LoyaltyScheme creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(LoyaltySchemeResponseDTO.fromModel(record), 'LoyaltyScheme created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create loyaltyScheme controller:');

      handleApprovalAwareError(error, res, 'Failed to create loyaltyScheme');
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

        sort_by: sortBy = 'customer_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await loyaltySchemeService.findAll({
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
          data: LoyaltySchemeResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'LoyaltySchemes retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll loyaltySchemes controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve loyaltySchemes');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await loyaltySchemeService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`LoyaltyScheme with id ${id} not found`);
        return;
      }

      res.sendSuccess(LoyaltySchemeResponseDTO.fromModel(record), 'LoyaltyScheme retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById loyaltyScheme controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve loyaltyScheme');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { customer_name, tier_name, email, phone, loyalty_number, points_per_hundred, spend_threshold, offer_name, city, start_date, end_date, status } = req.body;


      const result = await loyaltySchemeService.update(
        Number(id),
        {
          customer_name,
          tier_name,
          email,
          phone,
          loyalty_number,
          points_per_hundred,
          spend_threshold,
          offer_name,
          city,
          start_date,
          end_date,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`LoyaltyScheme with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.LOYALTY_SCHEME,
        entityId: Number(id),
        pendingMessage: 'LoyaltyScheme update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(LoyaltySchemeResponseDTO.fromModel(record), 'LoyaltyScheme updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update loyaltyScheme controller:');

      handleApprovalAwareError(error, res, 'Failed to update loyaltyScheme');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await loyaltySchemeService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`LoyaltyScheme with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.LOYALTY_SCHEME,
        entityId: Number(id),
        pendingMessage: 'LoyaltyScheme deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'LoyaltyScheme deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete loyaltyScheme controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete loyaltyScheme');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'customer_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await loyaltySchemeService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: LoyaltySchemeSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active loyaltySchemes retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive loyaltySchemes controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active loyaltySchemes');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'customer_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await loyaltySchemeService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel loyaltyScheme controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export loyaltySchemes');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await loyaltySchemeService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate loyaltyScheme controller:');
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

      const result = await loyaltySchemeService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'LoyaltyScheme import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile loyaltyScheme controller:');
      const message = getErrorMessage(error) || 'Failed to import loyaltySchemes';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, loyaltySchemeService.approveApprovalRequest.bind(loyaltySchemeService), {
      findEntity: (entityId) => loyaltySchemeService.findById(entityId),
      toEntityDto: (record) => LoyaltySchemeResponseDTO.fromModel(record),
      successApproveMessage: 'LoyaltyScheme approval request approved successfully',
      successRejectMessage: 'LoyaltyScheme approval request rejected successfully',
      failureApproveMessage: 'Failed to approve loyaltyScheme approval request',
      failureRejectMessage: 'Failed to reject loyaltyScheme approval request',
      errorApproveLog: 'Error approving loyaltyScheme approval request',
      errorRejectLog: 'Error rejecting loyaltyScheme approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, loyaltySchemeService.rejectApprovalRequest.bind(loyaltySchemeService), {
      successRejectMessage: 'LoyaltyScheme approval request rejected successfully',
      failureRejectMessage: 'Failed to reject loyaltyScheme approval request',
      errorRejectLog: 'Error rejecting loyaltyScheme approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await loyaltySchemeService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`LoyaltyScheme with id ${id} not found`);
        return;
      }

      res.sendSuccess(LoyaltySchemeResponseDTO.fromModel(record), 'LoyaltyScheme status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus loyaltyScheme controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update loyaltyScheme status');
    }
  }
}

export default new LoyaltySchemeController();
