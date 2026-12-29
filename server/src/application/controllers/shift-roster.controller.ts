
import { logger } from '@config/logger';
import { ShiftRosterResponseDTO, ShiftRosterSummaryDTO } from '@dtos/shift-roster.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import shiftRosterService from '@services/shift-roster.service';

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
 * ShiftRoster Controller
 * Handles HTTP requests for shiftRoster operations
 */
class ShiftRosterController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { staff_name, shift_day, shift_date, start_time, end_time, store_name, status } = req.body;


      const result = await shiftRosterService.create(
        {
          staff_name,
          shift_day,
          shift_date,
          start_time,
          end_time,
          store_name,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SHIFT_ROSTER,
        pendingMessage: 'ShiftRoster creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(ShiftRosterResponseDTO.fromModel(record), 'ShiftRoster created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create shiftRoster controller:');

      handleApprovalAwareError(error, res, 'Failed to create shiftRoster');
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

      const result = await shiftRosterService.findAll({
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
          data: ShiftRosterResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'ShiftRosters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll shiftRosters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve shiftRosters');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await shiftRosterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`ShiftRoster with id ${id} not found`);
        return;
      }

      res.sendSuccess(ShiftRosterResponseDTO.fromModel(record), 'ShiftRoster retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById shiftRoster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve shiftRoster');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { staff_name, shift_day, shift_date, start_time, end_time, store_name, status } = req.body;


      const result = await shiftRosterService.update(
        Number(id),
        {
          staff_name,
          shift_day,
          shift_date,
          start_time,
          end_time,
          store_name,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`ShiftRoster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SHIFT_ROSTER,
        entityId: Number(id),
        pendingMessage: 'ShiftRoster update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(ShiftRosterResponseDTO.fromModel(record), 'ShiftRoster updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update shiftRoster controller:');

      handleApprovalAwareError(error, res, 'Failed to update shiftRoster');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await shiftRosterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`ShiftRoster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.SHIFT_ROSTER,
        entityId: Number(id),
        pendingMessage: 'ShiftRoster deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'ShiftRoster deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete shiftRoster controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete shiftRoster');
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

      const result = await shiftRosterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: ShiftRosterSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active shiftRosters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive shiftRosters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active shiftRosters');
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

      const { buffer, filename, rowCount } = await shiftRosterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel shiftRoster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export shiftRosters');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await shiftRosterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate shiftRoster controller:');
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

      const result = await shiftRosterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'ShiftRoster import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile shiftRoster controller:');
      const message = getErrorMessage(error) || 'Failed to import shiftRosters';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, shiftRosterService.approveApprovalRequest.bind(shiftRosterService), {
      findEntity: (entityId) => shiftRosterService.findById(entityId),
      toEntityDto: (record) => ShiftRosterResponseDTO.fromModel(record),
      successApproveMessage: 'ShiftRoster approval request approved successfully',
      successRejectMessage: 'ShiftRoster approval request rejected successfully',
      failureApproveMessage: 'Failed to approve shiftRoster approval request',
      failureRejectMessage: 'Failed to reject shiftRoster approval request',
      errorApproveLog: 'Error approving shiftRoster approval request',
      errorRejectLog: 'Error rejecting shiftRoster approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, shiftRosterService.rejectApprovalRequest.bind(shiftRosterService), {
      successRejectMessage: 'ShiftRoster approval request rejected successfully',
      failureRejectMessage: 'Failed to reject shiftRoster approval request',
      errorRejectLog: 'Error rejecting shiftRoster approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await shiftRosterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`ShiftRoster with id ${id} not found`);
        return;
      }

      res.sendSuccess(ShiftRosterResponseDTO.fromModel(record), 'ShiftRoster status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus shiftRoster controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update shiftRoster status');
    }
  }
}

export default new ShiftRosterController();
