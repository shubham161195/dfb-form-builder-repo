
import { logger } from '@config/logger';
import { MenuCardResponseDTO, MenuCardSummaryDTO } from '@dtos/menu-card.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import menuCardMasterService from '@services/menu-card-master.service';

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
 * MenuCard Controller
 * Handles HTTP requests for menu-card operations
 */
class MenuCardMasterController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { name, menu_card, status } = req.body;


      const exists = await menuCardMasterService.isNameExists(name);
      if (exists) {
        res.sendConflict(`MenuCard with name '${name}' already exists`);
        return;
      }


      const result = await menuCardMasterService.create(
        {
          name,
          menu_card,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MENU_CARD,
        pendingMessage: 'MenuCard creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(MenuCardResponseDTO.fromModel(record), 'MenuCard created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create menu-card controller:');

      handleApprovalAwareError(error, res, 'Failed to create menu-card');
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

      const result = await menuCardMasterService.findAll({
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
          data: MenuCardResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Menu-cards retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll menu-cards controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve menu-cards');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await menuCardMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`MenuCard with id ${id} not found`);
        return;
      }

      res.sendSuccess(MenuCardResponseDTO.fromModel(record), 'MenuCard retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById menu-card controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve menu-card');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { name, menu_card, status } = req.body;


      if (name) {
        const exists = await menuCardMasterService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`MenuCard with name '${name}' already exists`);
          return;
        }
      }


      const result = await menuCardMasterService.update(
        Number(id),
        {
          name,
          menu_card,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`MenuCard with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MENU_CARD,
        entityId: Number(id),
        pendingMessage: 'MenuCard update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(MenuCardResponseDTO.fromModel(record), 'MenuCard updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update menu-card controller:');

      handleApprovalAwareError(error, res, 'Failed to update menu-card');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await menuCardMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`MenuCard with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MENU_CARD,
        entityId: Number(id),
        pendingMessage: 'MenuCard deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'MenuCard deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete menu-card controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete menu-card');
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

      const result = await menuCardMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: MenuCardSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active menu-cards retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive menu-cards controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active menu-cards');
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

      const { buffer, filename, rowCount } = await menuCardMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel menu-card controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export menu-cards');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await menuCardMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate menu-card controller:');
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

      const result = await menuCardMasterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'MenuCard import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile menu-card controller:');
      const message = getErrorMessage(error) || 'Failed to import menu-cards';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, menuCardMasterService.approveApprovalRequest.bind(menuCardMasterService), {
      findEntity: (entityId) => menuCardMasterService.findById(entityId),
      toEntityDto: (record) => MenuCardResponseDTO.fromModel(record),
      successApproveMessage: 'MenuCard approval request approved successfully',
      successRejectMessage: 'MenuCard approval request rejected successfully',
      failureApproveMessage: 'Failed to approve menu-card approval request',
      failureRejectMessage: 'Failed to reject menu-card approval request',
      errorApproveLog: 'Error approving menu-card approval request',
      errorRejectLog: 'Error rejecting menu-card approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, menuCardMasterService.rejectApprovalRequest.bind(menuCardMasterService), {
      successRejectMessage: 'MenuCard approval request rejected successfully',
      failureRejectMessage: 'Failed to reject menu-card approval request',
      errorRejectLog: 'Error rejecting menu-card approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await menuCardMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`MenuCard with id ${id} not found`);
        return;
      }

      res.sendSuccess(MenuCardResponseDTO.fromModel(record), 'MenuCard status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus menu-card controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update menu-card status');
    }
  }
}

export default new MenuCardMasterController();
