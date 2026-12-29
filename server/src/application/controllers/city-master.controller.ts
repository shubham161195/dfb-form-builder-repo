
import { logger } from '@config/logger';
import { CityResponseDTO, CitySummaryDTO } from '@dtos/city.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import cityMasterService from '@services/city-master.service';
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
 * City Controller
 * Handles HTTP requests for city operations
 */
class CityMasterController {
  /**
   * Method to create a new city. Checks for existing city names and handles the approval workflow.
   *
   * @param req
   * @param res
   *
   * @returns object containing the created city or pending approval information
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, district_id, status } = req.body;


      const exists = await cityMasterService.isNameExists(name);
      if (exists) {
        res.sendConflict(`City with name '${name}' already exists`);
        return;
      }


      const result = await cityMasterService.create(
        {
          name,
          district_id,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CITY,
        pendingMessage: 'City creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(CityResponseDTO.fromModel(record), 'City created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create city controller:');

      handleApprovalAwareError(error, res, 'Failed to create city');
    }
  }

  /**
   * Method to retrieve all cities with optional filtering, sorting, and pagination.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of cities and pagination info
   */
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

      const result = await cityMasterService.findAll({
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
          data: CityResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Cities retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll cities controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve cities');
    }
  }

  /**
   * Method to retrieve a city by its ID.
   *
   * @param req
   * @param res
   *
   * @returns object containing the city details or a not found response
   */
  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await cityMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`City with id ${id} not found`);
        return;
      }

      res.sendSuccess(CityResponseDTO.fromModel(record), 'City retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById city controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve city');
    }
  }

  /**
   * Method to update an existing city. Checks for duplicate names and handles the approval workflow.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated city or pending approval information
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, district_id, status } = req.body;


      if (name) {
        const exists = await cityMasterService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`City with name '${name}' already exists`);
          return;
        }
      }


      const result = await cityMasterService.update(
        Number(id),
        {
          name,
          district_id,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`City with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CITY,
        entityId: Number(id),
        pendingMessage: 'City update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(CityResponseDTO.fromModel(record), 'City updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update city controller:');

      handleApprovalAwareError(error, res, 'Failed to update city');
    }
  }

  /**
   * Method to delete an existing city.
   *
   * @param req
   * @param res
   *
   * @returns object containing the deleted city or pending approval information
   */
  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await cityMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`City with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CITY,
        entityId: Number(id),
        pendingMessage: 'City deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'City deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete city controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete city');
    }
  }

  /**
   * Method to retrieve all active cities.
   *
   * @param _req
   * @param res
   *
   * @returns object containing the list of active cities
   */
  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        // ***** Start Form Builder Testing *****
        district_id: districtId,
        districtId: districtIdAlias,
        // **** End Form Builder Testing ****
        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await cityMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        // ***** Start Form Builder Testing *****
        districtId: districtId === undefined && districtIdAlias === undefined
          ? undefined
          : Number(districtId ?? districtIdAlias),
        // **** End Form Builder Testing ****
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: CitySummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active cities retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive cities controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active cities');
    }
  }

  /**
   * Method to export cities to an Excel file.
   *
   * @param req
   * @param res
   *
   * @returns Excel file containing the exported cities
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await cityMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel city controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export cities');
    }
  }

  /**
   * Method to download a city import template file.
   *
   * @param req
   * @param res
   *
   * @returns CSV or Excel import template file
   */
  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
      const template = await cityMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', template.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${template.filename}"`);
      res.send(template.buffer);
    } catch (error) {
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  /**
   * Method to import cities from an uploaded CSV or Excel file.
   *
   * @param req
   * @param res
   *
   * @returns object containing import summary counts and errors
   */
  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.file?.buffer) return void res.sendBadRequest('Import file is required (field name: file)');
      const result = await cityMasterService.importFromFile(
        req.file.buffer, req.file.originalname || 'import.csv', toApprovalActor(req)
      );
      res.sendSuccess(result, 'City import completed');
    } catch (error) {
      const message = getErrorMessage(error) || 'Failed to import cities';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) return void res.sendBadRequest(message);
      res.sendServerError(message);
    }
  }


  /**
   * Method to approve a city approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the approved city or pending approval information
   */
  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, cityMasterService.approveApprovalRequest.bind(cityMasterService), {
      findEntity: (entityId) => cityMasterService.findById(entityId),
      toEntityDto: (record) => CityResponseDTO.fromModel(record),
      successApproveMessage: 'City approval request approved successfully',
      successRejectMessage: 'City approval request rejected successfully',
      failureApproveMessage: 'Failed to approve city approval request',
      failureRejectMessage: 'Failed to reject city approval request',
      errorApproveLog: 'Error approving city approval request',
      errorRejectLog: 'Error rejecting city approval request',
    });
  }

  /**
   * Method to reject a city approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the rejection result
   */
  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, cityMasterService.rejectApprovalRequest.bind(cityMasterService), {
      successRejectMessage: 'City approval request rejected successfully',
      failureRejectMessage: 'Failed to reject city approval request',
      errorRejectLog: 'Error rejecting city approval request',
    });
  }

  /**
   * Method to update the status of a city.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated city
   */
  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await cityMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`City with id ${id} not found`);
        return;
      }

      res.sendSuccess(CityResponseDTO.fromModel(record), 'City status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus city controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update city status');
    }
  }
}

export default new CityMasterController();
