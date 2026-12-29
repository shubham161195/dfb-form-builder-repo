
import { logger } from '@config/logger';
import { LocalCampaignResponseDTO, LocalCampaignSummaryDTO } from '@dtos/local-campaign.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import localCampaignService from '@services/local-campaign.service';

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
 * LocalCampaign Controller
 * Handles HTTP requests for localCampaign operations
 */
class LocalCampaignController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { offer_name, offer_type, store_name, start_date, end_date, status } = req.body;


      const result = await localCampaignService.create(
        {
          offer_name,
          offer_type,
          store_name,
          start_date,
          end_date,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.LOCAL_CAMPAIGN,
        pendingMessage: 'LocalCampaign creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(LocalCampaignResponseDTO.fromModel(record), 'LocalCampaign created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create localCampaign controller:');

      handleApprovalAwareError(error, res, 'Failed to create localCampaign');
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

        sort_by: sortBy = 'offer_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await localCampaignService.findAll({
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
          data: LocalCampaignResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'LocalCampaigns retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll localCampaigns controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve localCampaigns');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await localCampaignService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`LocalCampaign with id ${id} not found`);
        return;
      }

      res.sendSuccess(LocalCampaignResponseDTO.fromModel(record), 'LocalCampaign retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById localCampaign controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve localCampaign');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { offer_name, offer_type, store_name, start_date, end_date, status } = req.body;


      const result = await localCampaignService.update(
        Number(id),
        {
          offer_name,
          offer_type,
          store_name,
          start_date,
          end_date,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`LocalCampaign with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.LOCAL_CAMPAIGN,
        entityId: Number(id),
        pendingMessage: 'LocalCampaign update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(LocalCampaignResponseDTO.fromModel(record), 'LocalCampaign updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update localCampaign controller:');

      handleApprovalAwareError(error, res, 'Failed to update localCampaign');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await localCampaignService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`LocalCampaign with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.LOCAL_CAMPAIGN,
        entityId: Number(id),
        pendingMessage: 'LocalCampaign deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'LocalCampaign deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete localCampaign controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete localCampaign');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'offer_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await localCampaignService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: LocalCampaignSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active localCampaigns retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive localCampaigns controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active localCampaigns');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'offer_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await localCampaignService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel localCampaign controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export localCampaigns');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await localCampaignService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate localCampaign controller:');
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

      const result = await localCampaignService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'LocalCampaign import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile localCampaign controller:');
      const message = getErrorMessage(error) || 'Failed to import localCampaigns';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, localCampaignService.approveApprovalRequest.bind(localCampaignService), {
      findEntity: (entityId) => localCampaignService.findById(entityId),
      toEntityDto: (record) => LocalCampaignResponseDTO.fromModel(record),
      successApproveMessage: 'LocalCampaign approval request approved successfully',
      successRejectMessage: 'LocalCampaign approval request rejected successfully',
      failureApproveMessage: 'Failed to approve localCampaign approval request',
      failureRejectMessage: 'Failed to reject localCampaign approval request',
      errorApproveLog: 'Error approving localCampaign approval request',
      errorRejectLog: 'Error rejecting localCampaign approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, localCampaignService.rejectApprovalRequest.bind(localCampaignService), {
      successRejectMessage: 'LocalCampaign approval request rejected successfully',
      failureRejectMessage: 'Failed to reject localCampaign approval request',
      errorRejectLog: 'Error rejecting localCampaign approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await localCampaignService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`LocalCampaign with id ${id} not found`);
        return;
      }

      res.sendSuccess(LocalCampaignResponseDTO.fromModel(record), 'LocalCampaign status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus localCampaign controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update localCampaign status');
    }
  }
}

export default new LocalCampaignController();
