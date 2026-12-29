
import { logger } from '@config/logger';
import { CentralVendorResponseDTO, CentralVendorSummaryDTO } from '@dtos/central-vendor.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import centralVendorService from '@services/central-vendor.service';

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
 * CentralVendor Controller
 * Handles HTTP requests for centralVendor operations
 */
class CentralVendorController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { vendor_name, vendor_id, contact_person, email, phone, gst_number, bank_account, address, compliance_document, contract_reference, sku_mapping, status } = req.body;


      const result = await centralVendorService.create(
        {
          vendor_name,
          vendor_id,
          contact_person,
          email,
          phone,
          gst_number,
          bank_account,
          address,
          compliance_document,
          contract_reference,
          sku_mapping,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CENTRAL_VENDOR,
        pendingMessage: 'CentralVendor creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(CentralVendorResponseDTO.fromModel(record), 'CentralVendor created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create centralVendor controller:');

      handleApprovalAwareError(error, res, 'Failed to create centralVendor');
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

        sort_by: sortBy = 'vendor_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await centralVendorService.findAll({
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
          data: CentralVendorResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'CentralVendors retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll centralVendors controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve centralVendors');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await centralVendorService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`CentralVendor with id ${id} not found`);
        return;
      }

      res.sendSuccess(CentralVendorResponseDTO.fromModel(record), 'CentralVendor retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById centralVendor controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve centralVendor');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { vendor_name, vendor_id, contact_person, email, phone, gst_number, bank_account, address, compliance_document, contract_reference, sku_mapping, status } = req.body;


      const result = await centralVendorService.update(
        Number(id),
        {
          vendor_name,
          vendor_id,
          contact_person,
          email,
          phone,
          gst_number,
          bank_account,
          address,
          compliance_document,
          contract_reference,
          sku_mapping,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`CentralVendor with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CENTRAL_VENDOR,
        entityId: Number(id),
        pendingMessage: 'CentralVendor update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(CentralVendorResponseDTO.fromModel(record), 'CentralVendor updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update centralVendor controller:');

      handleApprovalAwareError(error, res, 'Failed to update centralVendor');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await centralVendorService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`CentralVendor with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CENTRAL_VENDOR,
        entityId: Number(id),
        pendingMessage: 'CentralVendor deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'CentralVendor deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete centralVendor controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete centralVendor');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'vendor_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await centralVendorService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: CentralVendorSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active centralVendors retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive centralVendors controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active centralVendors');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'vendor_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await centralVendorService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel centralVendor controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export centralVendors');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await centralVendorService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate centralVendor controller:');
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

      const result = await centralVendorService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'CentralVendor import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile centralVendor controller:');
      const message = getErrorMessage(error) || 'Failed to import centralVendors';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, centralVendorService.approveApprovalRequest.bind(centralVendorService), {
      findEntity: (entityId) => centralVendorService.findById(entityId),
      toEntityDto: (record) => CentralVendorResponseDTO.fromModel(record),
      successApproveMessage: 'CentralVendor approval request approved successfully',
      successRejectMessage: 'CentralVendor approval request rejected successfully',
      failureApproveMessage: 'Failed to approve centralVendor approval request',
      failureRejectMessage: 'Failed to reject centralVendor approval request',
      errorApproveLog: 'Error approving centralVendor approval request',
      errorRejectLog: 'Error rejecting centralVendor approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, centralVendorService.rejectApprovalRequest.bind(centralVendorService), {
      successRejectMessage: 'CentralVendor approval request rejected successfully',
      failureRejectMessage: 'Failed to reject centralVendor approval request',
      errorRejectLog: 'Error rejecting centralVendor approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await centralVendorService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`CentralVendor with id ${id} not found`);
        return;
      }

      res.sendSuccess(CentralVendorResponseDTO.fromModel(record), 'CentralVendor status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus centralVendor controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update centralVendor status');
    }
  }
}

export default new CentralVendorController();
