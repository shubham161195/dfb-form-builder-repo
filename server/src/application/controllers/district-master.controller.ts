
import { logger } from '@config/logger';
import { DistrictResponseDTO, DistrictSummaryDTO } from '@dtos/district.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import districtMasterService from '@services/district-master.service';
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
 * District Controller
 * Handles HTTP requests for district operations
 */
class DistrictMasterController {
  /**
   * Method to create a new district and handle the approval workflow.
   *
   * @param req
   * @param res
   *
   * @returns object containing the created district or pending approval information
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { district_name, state_id, status } = req.body;


      const result = await districtMasterService.create(
        {
          district_name,
          state_id,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.DISTRICT,
        pendingMessage: 'District creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(DistrictResponseDTO.fromModel(record), 'District created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create district controller:');

      handleApprovalAwareError(error, res, 'Failed to create district');
    }
  }

  /**
   * Method to retrieve all districts with optional filtering, sorting, and pagination.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of districts and pagination info
   */
  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        status,

        sort_by: sortBy = 'district_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await districtMasterService.findAll({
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
          data: DistrictResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Districts retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll districts controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve districts');
    }
  }

  /**
   * Method to retrieve a district by its ID.
   *
   * @param req
   * @param res
   *
   * @returns object containing the district details or a not found response
   */
  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await districtMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`District with id ${id} not found`);
        return;
      }

      res.sendSuccess(DistrictResponseDTO.fromModel(record), 'District retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById district controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve district');
    }
  }

  /**
   * Method to update an existing district and handle the approval workflow.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated district or pending approval information
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { district_name, state_id, status } = req.body;


      const result = await districtMasterService.update(
        Number(id),
        {
          district_name,
          state_id,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`District with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.DISTRICT,
        entityId: Number(id),
        pendingMessage: 'District update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(DistrictResponseDTO.fromModel(record), 'District updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update district controller:');

      handleApprovalAwareError(error, res, 'Failed to update district');
    }
  }

  /**
   * Method to delete an existing district.
   *
   * @param req
   * @param res
   *
   * @returns object containing the deleted district or pending approval information
   */
  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await districtMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`District with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.DISTRICT,
        entityId: Number(id),
        pendingMessage: 'District deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'District deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete district controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete district');
    }
  }

  /**
   * Method to retrieve all active districts.
   *
   * @param _req
   * @param res
   *
   * @returns object containing the list of active districts
   */
  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        state_id: stateId,
        sort_by: sortBy = 'districtName',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await districtMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        stateId: stateId === undefined ? undefined : Number(stateId),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: DistrictSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active districts retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive districts controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active districts');
    }
  }

  /**
   * Method to export districts to an Excel file.
   *
   * @param req
   * @param res
   *
   * @returns Excel file containing the exported districts
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'district_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await districtMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel district controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export districts');
    }
  }

  /**
   * Method to download a district import template file.
   *
   * @param req
   * @param res
   *
   * @returns CSV or Excel import template file
   */
  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
      const template = await districtMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', template.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${template.filename}"`);
      res.send(template.buffer);
    } catch (error) {
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  /**
   * Method to import districts from an uploaded CSV or Excel file.
   *
   * @param req
   * @param res
   *
   * @returns object containing import summary counts and errors
   */
  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.file?.buffer) return void res.sendBadRequest('Import file is required (field name: file)');
      const result = await districtMasterService.importFromFile(
        req.file.buffer, req.file.originalname || 'import.csv', toApprovalActor(req)
      );
      res.sendSuccess(result, 'District import completed');
    } catch (error) {
      const message = getErrorMessage(error) || 'Failed to import districts';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) return void res.sendBadRequest(message);
      res.sendServerError(message);
    }
  }


  /**
   * Method to approve a district approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the approved district or pending approval information
   */
  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, districtMasterService.approveApprovalRequest.bind(districtMasterService), {
      findEntity: (entityId) => districtMasterService.findById(entityId),
      toEntityDto: (record) => DistrictResponseDTO.fromModel(record),
      successApproveMessage: 'District approval request approved successfully',
      successRejectMessage: 'District approval request rejected successfully',
      failureApproveMessage: 'Failed to approve district approval request',
      failureRejectMessage: 'Failed to reject district approval request',
      errorApproveLog: 'Error approving district approval request',
      errorRejectLog: 'Error rejecting district approval request',
    });
  }

  /**
   * Method to reject a district approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the rejection result
   */
  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, districtMasterService.rejectApprovalRequest.bind(districtMasterService), {
      successRejectMessage: 'District approval request rejected successfully',
      failureRejectMessage: 'Failed to reject district approval request',
      errorRejectLog: 'Error rejecting district approval request',
    });
  }

  /**
   * Method to update the status of a district.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated district
   */
  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await districtMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`District with id ${id} not found`);
        return;
      }

      res.sendSuccess(DistrictResponseDTO.fromModel(record), 'District status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus district controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update district status');
    }
  }
}

export default new DistrictMasterController();
