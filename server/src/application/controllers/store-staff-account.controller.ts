
import { logger } from '@config/logger';
import { StoreStaffAccountResponseDTO, StoreStaffAccountSummaryDTO } from '@dtos/store-staff-account.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import storeStaffAccountService from '@services/store-staff-account.service';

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
 * StoreStaffAccount Controller
 * Handles HTTP requests for storeStaffAccount operations
 */
class StoreStaffAccountController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { staff_name, user_id, role_name, store_name, phone, status } = req.body;


      const result = await storeStaffAccountService.create(
        {
          staff_name,
          user_id,
          role_name,
          store_name,
          phone,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_STAFF_ACCOUNT,
        pendingMessage: 'StoreStaffAccount creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(StoreStaffAccountResponseDTO.fromModel(record), 'StoreStaffAccount created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create storeStaffAccount controller:');

      handleApprovalAwareError(error, res, 'Failed to create storeStaffAccount');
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

        sort_by: sortBy = 'staff_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await storeStaffAccountService.findAll({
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
          data: StoreStaffAccountResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'StoreStaffAccounts retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll storeStaffAccounts controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeStaffAccounts');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await storeStaffAccountService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`StoreStaffAccount with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreStaffAccountResponseDTO.fromModel(record), 'StoreStaffAccount retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById storeStaffAccount controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeStaffAccount');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { staff_name, user_id, role_name, store_name, phone, status } = req.body;


      const result = await storeStaffAccountService.update(
        Number(id),
        {
          staff_name,
          user_id,
          role_name,
          store_name,
          phone,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`StoreStaffAccount with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_STAFF_ACCOUNT,
        entityId: Number(id),
        pendingMessage: 'StoreStaffAccount update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(StoreStaffAccountResponseDTO.fromModel(record), 'StoreStaffAccount updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update storeStaffAccount controller:');

      handleApprovalAwareError(error, res, 'Failed to update storeStaffAccount');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await storeStaffAccountService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`StoreStaffAccount with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_STAFF_ACCOUNT,
        entityId: Number(id),
        pendingMessage: 'StoreStaffAccount deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'StoreStaffAccount deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete storeStaffAccount controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete storeStaffAccount');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'staff_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await storeStaffAccountService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: StoreStaffAccountSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active storeStaffAccounts retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive storeStaffAccounts controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active storeStaffAccounts');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'staff_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await storeStaffAccountService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel storeStaffAccount controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export storeStaffAccounts');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await storeStaffAccountService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate storeStaffAccount controller:');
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

      const result = await storeStaffAccountService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'StoreStaffAccount import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile storeStaffAccount controller:');
      const message = getErrorMessage(error) || 'Failed to import storeStaffAccounts';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, storeStaffAccountService.approveApprovalRequest.bind(storeStaffAccountService), {
      findEntity: (entityId) => storeStaffAccountService.findById(entityId),
      toEntityDto: (record) => StoreStaffAccountResponseDTO.fromModel(record),
      successApproveMessage: 'StoreStaffAccount approval request approved successfully',
      successRejectMessage: 'StoreStaffAccount approval request rejected successfully',
      failureApproveMessage: 'Failed to approve storeStaffAccount approval request',
      failureRejectMessage: 'Failed to reject storeStaffAccount approval request',
      errorApproveLog: 'Error approving storeStaffAccount approval request',
      errorRejectLog: 'Error rejecting storeStaffAccount approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, storeStaffAccountService.rejectApprovalRequest.bind(storeStaffAccountService), {
      successRejectMessage: 'StoreStaffAccount approval request rejected successfully',
      failureRejectMessage: 'Failed to reject storeStaffAccount approval request',
      errorRejectLog: 'Error rejecting storeStaffAccount approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await storeStaffAccountService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`StoreStaffAccount with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreStaffAccountResponseDTO.fromModel(record), 'StoreStaffAccount status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus storeStaffAccount controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update storeStaffAccount status');
    }
  }
}

export default new StoreStaffAccountController();
