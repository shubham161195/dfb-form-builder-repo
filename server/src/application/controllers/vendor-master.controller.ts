
import { logger } from '@config/logger';
import { VendorMasterResponseDTO, VendorMasterSummaryDTO } from '@dtos/vendor-master.dto';
import {
  VendorAssignmentActiveMaterialListDTO,
  VendorAssignmentActiveSkuListDTO,
  VendorAssignmentListDTO,
  VendorAssignmentMutationDTO,
} from '@application/dtos/vendor-assignment.dto';
import { ApprovalRequestDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import vendorMasterService from '@services/vendor-master.service';

import { Response } from 'express';
import {
  handleApprovalAwareError,
  handleEntityApprovalReject,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { isAlreadyInactiveError } from '@application/helpers/status.helper';


/**
 * VendorMaster Controller
 * Handles HTTP requests for vendor_master operations
 */
class VendorMasterController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { name, description, phone1, phone2, email, addess, Note, status } = req.body;


      const exists = await vendorMasterService.isNameExists(name);
      if (exists) {
        res.sendConflict(`VendorMaster with name '${name}' already exists`);
        return;
      }


      const result = await vendorMasterService.create(
        {
          name,
          description,
          phone1,
          phone2,
          email,
          addess,
          Note,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.VENDOR_MASTER,
        pendingMessage: 'VendorMaster creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(VendorMasterResponseDTO.fromModel(record), 'VendorMaster created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create vendor_master controller:');

      handleApprovalAwareError(error, res, 'Failed to create vendor_master');
    }
  }

  async assign(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { sku, material } = req.body;
      const result = await vendorMasterService.assign({ sku, material }, toApprovalActor(req));

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.VENDOR_ASSIGNMENT,
        pendingMessage: 'Vendor assignment submitted for approval',
        onApplied: (data) =>
          res.sendCreated(new VendorAssignmentMutationDTO(data), 'Vendor assignment created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error }, 'Error in assign vendor_master controller:');
      handleApprovalAwareError(error, res, 'Failed to assign vendor sku/material');
    }
  }

  async listAssignments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        vendor_id,
        sku_id,
        material_id,
      } = req.query;

      const result = await vendorMasterService.listAssignments({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        vendor_id: vendor_id !== undefined ? Number(vendor_id) : undefined,
        sku_id: sku_id !== undefined ? Number(sku_id) : undefined,
        material_id: material_id !== undefined ? Number(material_id) : undefined,
      });

      res.sendSuccess(
        {
          ...new VendorAssignmentListDTO(result.sku, result.material),
          pagination: result.pagination,
        },
        'Vendor assignments retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in listAssignments vendor_master controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve vendor assignments');
    }
  }

  async listActiveSkuAssignments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { vendor_id } = req.query;
      const result = await vendorMasterService.listActiveSkuAssignments(Number(vendor_id));

      res.sendSuccess(
        new VendorAssignmentActiveSkuListDTO(result),
        'Active vendor SKU assignments retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in listActiveSkuAssignments vendor_master controller:');
      handleApprovalAwareError(error, res, 'Failed to retrieve active vendor SKU assignments');
    }
  }

  async listActiveMaterialAssignments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { vendor_id } = req.query;
      const result = await vendorMasterService.listActiveMaterialAssignments(Number(vendor_id));

      res.sendSuccess(
        new VendorAssignmentActiveMaterialListDTO(result),
        'Active vendor material assignments retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in listActiveMaterialAssignments vendor_master controller:');
      handleApprovalAwareError(error, res, 'Failed to retrieve active vendor material assignments');
    }
  }

  async updateAssignments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { sku, material } = req.body;
      const result = await vendorMasterService.updateAssignments({ sku, material }, toApprovalActor(req));

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.VENDOR_ASSIGNMENT,
        pendingMessage: 'Vendor assignment update submitted for approval',
        onApplied: (data) =>
          res.sendSuccess(new VendorAssignmentMutationDTO(data), 'Vendor assignment updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error }, 'Error in updateAssignments vendor_master controller:');
      handleApprovalAwareError(error, res, 'Failed to update vendor sku/material assignments');
    }
  }

  async approveAssignmentApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await vendorMasterService.approveAssignmentRequest(
        Number(req.params.requestId),
        toApprovalActor(req),
        req.body.comment
      );

      res.sendSuccess(
        ApprovalRequestDTO.fromModel(request),
        'Vendor assignment approval request approved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error approving vendor assignment approval request');
      handleApprovalAwareError(error, res, 'Failed to approve vendor assignment approval request');
    }
  }

  async rejectAssignmentApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(
      req,
      res,
      vendorMasterService.rejectAssignmentRequest.bind(vendorMasterService),
      {
        successRejectMessage: 'Vendor assignment approval request rejected successfully',
        failureRejectMessage: 'Failed to reject vendor assignment approval request',
        errorRejectLog: 'Error rejecting vendor assignment approval request',
      }
    );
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

      const result = await vendorMasterService.findAll({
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
          data: VendorMasterResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Vendor_masters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll vendor_masters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve vendor_masters');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await vendorMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`VendorMaster with id ${id} not found`);
        return;
      }

      res.sendSuccess(VendorMasterResponseDTO.fromModel(record), 'VendorMaster retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById vendor_master controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve vendor_master');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { name, description, phone1, phone2, email, addess, Note, status } = req.body;


      if (name) {
        const exists = await vendorMasterService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`VendorMaster with name '${name}' already exists`);
          return;
        }
      }


      const result = await vendorMasterService.update(
        Number(id),
        {
          name,
          description,
          phone1,
          phone2,
          email,
          addess,
          Note,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`VendorMaster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.VENDOR_MASTER,
        entityId: Number(id),
        pendingMessage: 'VendorMaster update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(VendorMasterResponseDTO.fromModel(record), 'VendorMaster updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update vendor_master controller:');

      handleApprovalAwareError(error, res, 'Failed to update vendor_master');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await vendorMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`VendorMaster with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.VENDOR_MASTER,
        entityId: Number(id),
        pendingMessage: 'VendorMaster deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'VendorMaster deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete vendor_master controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete vendor_master');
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

      const result = await vendorMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: VendorMasterSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active vendor_masters retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive vendor_masters controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active vendor_masters');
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

      const { buffer, filename, rowCount } = await vendorMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel vendor_master controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export vendor_masters');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await vendorMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate vendor_master controller:');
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

      const result = await vendorMasterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'VendorMaster import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile vendor_master controller:');
      const message = getErrorMessage(error) || 'Failed to import vendor_masters';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await vendorMasterService.approveApprovalRequest(
        Number(req.params.requestId),
        toApprovalActor(req),
        req.body.comment
      );

      if (request.entityType === ApprovalEntityType.VENDOR_ASSIGNMENT) {
        res.sendSuccess(
          ApprovalRequestDTO.fromModel(request),
          'Vendor assignment approval request approved successfully'
        );
        return;
      }

      const entityId = request.entityId;
      if (entityId) {
        const entity = await vendorMasterService.findById(entityId);
        if (entity) {
          res.sendSuccess(
            VendorMasterResponseDTO.fromModel(entity),
            'VendorMaster approval request approved successfully'
          );
          return;
        }
      }

      res.sendSuccess(
        ApprovalRequestDTO.fromModel(request),
        'VendorMaster approval request approved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error approving vendor_master approval request');
      handleApprovalAwareError(error, res, 'Failed to approve vendor_master approval request');
    }
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, vendorMasterService.rejectApprovalRequest.bind(vendorMasterService), {
      successRejectMessage: 'VendorMaster approval request rejected successfully',
      failureRejectMessage: 'Failed to reject vendor_master approval request',
      errorRejectLog: 'Error rejecting vendor_master approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await vendorMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`VendorMaster with id ${id} not found`);
        return;
      }

      res.sendSuccess(VendorMasterResponseDTO.fromModel(record), 'VendorMaster status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus vendor_master controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update vendor_master status');
    }
  }
}

export default new VendorMasterController();
