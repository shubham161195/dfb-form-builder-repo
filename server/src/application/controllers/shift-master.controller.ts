
import { logger } from '@config/logger';
import { ShiftMasterResponseDTO, ShiftMasterSummaryDTO } from '@dtos/shift-master.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import shiftMasterService from '@services/shift-master.service';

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
 * ShiftMaster Controller
 * Handles HTTP requests for shift_master operations
 */
class ShiftMasterController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { name, star_time, end_time, branch_id, status } = req.body;


      const exists = await shiftMasterService.isNameExists(name);
      if (exists) {
        res.sendConflict(`ShiftMaster with name '${name}' already exists`);
        return;
      }


      const result = await shiftMasterService.create(
        {
          name,
          star_time,
          end_time,
          branch_id,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SHIFT_MASTER,
        pendingMessage: 'ShiftMaster creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(ShiftMasterResponseDTO.fromModel(record), 'ShiftMaster created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create shift_master controller:');

      handleApprovalAwareError(error, res, 'Failed to create shift_master');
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

      const result = await shiftMasterService.findAll({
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
          data: ShiftMasterResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Shift_masters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll shift_masters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve shift_masters');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await shiftMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`ShiftMaster with id ${id} not found`);
        return;
      }

      res.sendSuccess(ShiftMasterResponseDTO.fromModel(record), 'ShiftMaster retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById shift_master controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve shift_master');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { name, star_time, end_time, branch_id, status } = req.body;


      if (name) {
        const exists = await shiftMasterService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`ShiftMaster with name '${name}' already exists`);
          return;
        }
      }


      const result = await shiftMasterService.update(
        Number(id),
        {
          name,
          star_time,
          end_time,
          branch_id,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`ShiftMaster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SHIFT_MASTER,
        entityId: Number(id),
        pendingMessage: 'ShiftMaster update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(ShiftMasterResponseDTO.fromModel(record), 'ShiftMaster updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update shift_master controller:');

      handleApprovalAwareError(error, res, 'Failed to update shift_master');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await shiftMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`ShiftMaster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SHIFT_MASTER,
        entityId: Number(id),
        pendingMessage: 'ShiftMaster deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'ShiftMaster deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete shift_master controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete shift_master');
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

      const result = await shiftMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: ShiftMasterSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active shift_masters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive shift_masters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active shift_masters');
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

      const { buffer, filename, rowCount } = await shiftMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel shift_master controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export shift_masters');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await shiftMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate shift_master controller:');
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

      const result = await shiftMasterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'ShiftMaster import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile shift_master controller:');
      const message = getErrorMessage(error) || 'Failed to import shift_masters';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, shiftMasterService.approveApprovalRequest.bind(shiftMasterService), {
      findEntity: (entityId) => shiftMasterService.findById(entityId),
      toEntityDto: (record) => ShiftMasterResponseDTO.fromModel(record),
      successApproveMessage: 'ShiftMaster approval request approved successfully',
      successRejectMessage: 'ShiftMaster approval request rejected successfully',
      failureApproveMessage: 'Failed to approve shift_master approval request',
      failureRejectMessage: 'Failed to reject shift_master approval request',
      errorApproveLog: 'Error approving shift_master approval request',
      errorRejectLog: 'Error rejecting shift_master approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, shiftMasterService.rejectApprovalRequest.bind(shiftMasterService), {
      successRejectMessage: 'ShiftMaster approval request rejected successfully',
      failureRejectMessage: 'Failed to reject shift_master approval request',
      errorRejectLog: 'Error rejecting shift_master approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await shiftMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`ShiftMaster with id ${id} not found`);
        return;
      }

      res.sendSuccess(ShiftMasterResponseDTO.fromModel(record), 'ShiftMaster status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus shift_master controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update shift_master status');
    }
  }
}

export default new ShiftMasterController();
