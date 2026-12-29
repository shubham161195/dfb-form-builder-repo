
import { logger } from '@config/logger';
import { StoreDeviceResponseDTO, StoreDeviceSummaryDTO } from '@dtos/store-device.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import storeDeviceService from '@services/store-device.service';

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
 * StoreDevice Controller
 * Handles HTTP requests for storeDevice operations
 */
class StoreDeviceController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { device_type, device_id, serial_number, model_name, device_status, store_name, install_date, warranty_until, ownership, status } = req.body;


      const result = await storeDeviceService.create(
        {
          device_type,
          device_id,
          serial_number,
          model_name,
          device_status,
          store_name,
          install_date,
          warranty_until,
          ownership,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_DEVICE,
        pendingMessage: 'StoreDevice creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(StoreDeviceResponseDTO.fromModel(record), 'StoreDevice created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create storeDevice controller:');

      handleApprovalAwareError(error, res, 'Failed to create storeDevice');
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

        sort_by: sortBy = 'device_type',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await storeDeviceService.findAll({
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
          data: StoreDeviceResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'StoreDevices retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll storeDevices controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeDevices');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await storeDeviceService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`StoreDevice with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreDeviceResponseDTO.fromModel(record), 'StoreDevice retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById storeDevice controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve storeDevice');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { device_type, device_id, serial_number, model_name, device_status, store_name, install_date, warranty_until, ownership, status } = req.body;


      const result = await storeDeviceService.update(
        Number(id),
        {
          device_type,
          device_id,
          serial_number,
          model_name,
          device_status,
          store_name,
          install_date,
          warranty_until,
          ownership,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`StoreDevice with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_DEVICE,
        entityId: Number(id),
        pendingMessage: 'StoreDevice update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(StoreDeviceResponseDTO.fromModel(record), 'StoreDevice updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update storeDevice controller:');

      handleApprovalAwareError(error, res, 'Failed to update storeDevice');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await storeDeviceService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`StoreDevice with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STORE_DEVICE,
        entityId: Number(id),
        pendingMessage: 'StoreDevice deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'StoreDevice deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete storeDevice controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete storeDevice');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'device_type',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await storeDeviceService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: StoreDeviceSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active storeDevices retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive storeDevices controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active storeDevices');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'device_type',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await storeDeviceService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel storeDevice controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export storeDevices');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await storeDeviceService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate storeDevice controller:');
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

      const result = await storeDeviceService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'StoreDevice import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile storeDevice controller:');
      const message = getErrorMessage(error) || 'Failed to import storeDevices';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, storeDeviceService.approveApprovalRequest.bind(storeDeviceService), {
      findEntity: (entityId) => storeDeviceService.findById(entityId),
      toEntityDto: (record) => StoreDeviceResponseDTO.fromModel(record),
      successApproveMessage: 'StoreDevice approval request approved successfully',
      successRejectMessage: 'StoreDevice approval request rejected successfully',
      failureApproveMessage: 'Failed to approve storeDevice approval request',
      failureRejectMessage: 'Failed to reject storeDevice approval request',
      errorApproveLog: 'Error approving storeDevice approval request',
      errorRejectLog: 'Error rejecting storeDevice approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, storeDeviceService.rejectApprovalRequest.bind(storeDeviceService), {
      successRejectMessage: 'StoreDevice approval request rejected successfully',
      failureRejectMessage: 'Failed to reject storeDevice approval request',
      errorRejectLog: 'Error rejecting storeDevice approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await storeDeviceService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`StoreDevice with id ${id} not found`);
        return;
      }

      res.sendSuccess(StoreDeviceResponseDTO.fromModel(record), 'StoreDevice status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus storeDevice controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update storeDevice status');
    }
  }
}

export default new StoreDeviceController();
