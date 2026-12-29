
import { logger } from '@config/logger';
import { DemoFormTestingResponseDTO, DemoFormTestingSummaryDTO } from '@dtos/demo-form-testing.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import demoFormTestingService from '@services/demo-form-testing.service';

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
 * DemoFormTesting Controller
 * Handles HTTP requests for demoFormTesting operations
 */
class DemoFormTestingController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { name, multi_select, multi_images, menu_items, state_id, district_id, country_id, external_state_id, city_id, status } = req.body;


      const exists = await demoFormTestingService.isNameExists(name);
      if (exists) {
        res.sendConflict(`DemoFormTesting with name '${name}' already exists`);
        return;
      }


      const result = await demoFormTestingService.create(
        {
          name,
          multi_select,
          multi_images,
          menu_items,
          state_id,
          district_id,
          country_id,
          external_state_id,
          city_id,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.DEMO_FORM_TESTING,
        pendingMessage: 'DemoFormTesting creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(DemoFormTestingResponseDTO.fromModel(record), 'DemoFormTesting created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create demoFormTesting controller:');

      handleApprovalAwareError(error, res, 'Failed to create demoFormTesting');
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

      const result = await demoFormTestingService.findAll({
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
          data: DemoFormTestingResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'DemoFormTestings retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll demoFormTestings controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve demoFormTestings');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await demoFormTestingService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`DemoFormTesting with id ${id} not found`);
        return;
      }

      res.sendSuccess(DemoFormTestingResponseDTO.fromModel(record), 'DemoFormTesting retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById demoFormTesting controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve demoFormTesting');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { name, multi_select, multi_images, menu_items, state_id, district_id, country_id, external_state_id, city_id, status } = req.body;


      if (name) {
        const exists = await demoFormTestingService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`DemoFormTesting with name '${name}' already exists`);
          return;
        }
      }


      const result = await demoFormTestingService.update(
        Number(id),
        {
          name,
          multi_select,
          multi_images,
          menu_items,
          state_id,
          district_id,
          country_id,
          external_state_id,
          city_id,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`DemoFormTesting with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.DEMO_FORM_TESTING,
        entityId: Number(id),
        pendingMessage: 'DemoFormTesting update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(DemoFormTestingResponseDTO.fromModel(record), 'DemoFormTesting updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update demoFormTesting controller:');

      handleApprovalAwareError(error, res, 'Failed to update demoFormTesting');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await demoFormTestingService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`DemoFormTesting with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.DEMO_FORM_TESTING,
        entityId: Number(id),
        pendingMessage: 'DemoFormTesting deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'DemoFormTesting deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete demoFormTesting controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete demoFormTesting');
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

      const result = await demoFormTestingService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: DemoFormTestingSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active demoFormTestings retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive demoFormTestings controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active demoFormTestings');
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

      const { buffer, filename, rowCount } = await demoFormTestingService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel demoFormTesting controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export demoFormTestings');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await demoFormTestingService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate demoFormTesting controller:');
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

      const result = await demoFormTestingService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'DemoFormTesting import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile demoFormTesting controller:');
      const message = getErrorMessage(error) || 'Failed to import demoFormTestings';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, demoFormTestingService.approveApprovalRequest.bind(demoFormTestingService), {
      findEntity: (entityId) => demoFormTestingService.findById(entityId),
      toEntityDto: (record) => DemoFormTestingResponseDTO.fromModel(record),
      successApproveMessage: 'DemoFormTesting approval request approved successfully',
      successRejectMessage: 'DemoFormTesting approval request rejected successfully',
      failureApproveMessage: 'Failed to approve demoFormTesting approval request',
      failureRejectMessage: 'Failed to reject demoFormTesting approval request',
      errorApproveLog: 'Error approving demoFormTesting approval request',
      errorRejectLog: 'Error rejecting demoFormTesting approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, demoFormTestingService.rejectApprovalRequest.bind(demoFormTestingService), {
      successRejectMessage: 'DemoFormTesting approval request rejected successfully',
      failureRejectMessage: 'Failed to reject demoFormTesting approval request',
      errorRejectLog: 'Error rejecting demoFormTesting approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await demoFormTestingService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`DemoFormTesting with id ${id} not found`);
        return;
      }

      res.sendSuccess(DemoFormTestingResponseDTO.fromModel(record), 'DemoFormTesting status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus demoFormTesting controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update demoFormTesting status');
    }
  }
}

export default new DemoFormTestingController();
