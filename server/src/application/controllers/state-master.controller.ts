
import { logger } from '@config/logger';
import { StateResponseDTO, StateSummaryDTO } from '@dtos/state.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import stateMasterService from '@services/state-master.service';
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
 * State Controller
 * Handles HTTP requests for state operations
 */
class StateMasterController {
  /**
   * Method to create a new state. It checks for existing state codes, creates the state, and handles approval workflow.
   * 
   * @param req 
   * @param res 
   * 
   * @returns object containing the created state or pending approval information
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { state_name, state_code, gst_state_code, status } = req.body;


      const exists = await stateMasterService.isCodeExists(state_code);
      if (exists) {
        res.sendConflict(`State with state code '${state_code}' already exists`);
        return;
      }


      const result = await stateMasterService.create(
        {
          state_name,
          state_code: state_code.toUpperCase(),
          gst_state_code: gst_state_code.toUpperCase(),
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STATE,
        pendingMessage: 'State creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(StateResponseDTO.fromModel(record), 'State created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create state controller:');

      handleApprovalAwareError(error, res, 'Failed to create state');
    }
  }

  /**
   * Method to retrieve all states with optional filtering, sorting, and pagination. It also handles pending approval states.
   * 
   * @param req 
   * @param res 
   * 
   * @returns Object containing the list of states, pending creates, and pagination info
   */
  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        status,

        sort_by: sortBy = 'state_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await stateMasterService.findAll({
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
          data: StateResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pending_creates: PendingUserCreateApprovalDTO.fromModels(result.pendingCreates),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'States retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll states controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve states');
    }
  }

  /**
   * Method to retrieve a state by its ID. It returns the state details or a not found response.
   * @param req 
   * @param res 
   * 
   * @returns Object containing the state details or a not found response
   */
  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await stateMasterService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`State with id ${id} not found`);
        return;
      }

      res.sendSuccess(StateResponseDTO.fromModel(record), 'State retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById state controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve state');
    }
  }

  /**
   * Method to update an existing state. It checks for existing state codes and updates the state details.
   * @param req 
   * @param res 
   * @returns Object containing the updated state or pending approval information
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { state_name, state_code, gst_state_code, status } = req.body;


      if (state_code) {
        const exists = await stateMasterService.isCodeExists(state_code, Number(id));
        if (exists) {
          res.sendConflict(`State with state code '${state_code}' already exists`);
          return;
        }
      }


      const result = await stateMasterService.update(
        Number(id),
        {
          state_name,
          state_code: state_code?.toUpperCase(),
          gst_state_code: gst_state_code?.toUpperCase(),
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`State with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STATE,
        entityId: Number(id),
        pendingMessage: 'State update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(StateResponseDTO.fromModel(record), 'State updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update state controller:');

      handleApprovalAwareError(error, res, 'Failed to update state');
    }
  }

  /**
   * Method to delete an existing state. It checks for the state's existence and handles the deletion process.
   * @param req 
   * @param res 
   * @returns Object containing the deleted state or pending approval information
   */
  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await stateMasterService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`State with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.STATE,
        entityId: Number(id),
        pendingMessage: 'State deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'State deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete state controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete state');
    }
  }

  /**
   * Method to retrieve all active states. It returns a list of active states.
   * @param _req 
   * @param res 
   * @returns Object containing the list of active states
   */
  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        sort_by: sortBy = 'stateName',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await stateMasterService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: StateSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active states retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive states controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active states');
    }
  }

  /**
   * Method to export states to an Excel file. It handles filtering, sorting, and returns the file as a response.
   * 
   * @param req 
   * @param res 
   * 
   * @returns Excel file containing the exported states
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'state_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await stateMasterService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel state controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export states');
    }
  }

  /**
   * Method to download a state import template file.
   *
   * @param req
   * @param res
   *
   * @returns CSV or Excel import template file
   */
  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await stateMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate state controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  /**
   * Method to import states from an uploaded CSV or Excel file.
   *
   * @param req
   * @param res
   *
   * @returns object containing import summary counts and errors
   */
  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const file = req.file;
      if (!file?.buffer) {
        res.sendBadRequest('Import file is required (field name: file)');
        return;
      }

      const result = await stateMasterService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'State import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile state controller:');
      const message = getErrorMessage(error) || 'Failed to import states';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }

  /**
   * method to approve a state approval request. It handles the approval process and returns the appropriate response.
   * 
   * @param req 
   * @param res 
   * @returns Object containing the approved state or pending approval information
   * 
   * @throws Error if the approval process fails
   */

  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, stateMasterService.approveApprovalRequest.bind(stateMasterService), {
      findEntity: (entityId) => stateMasterService.findById(entityId),
      toEntityDto: (record) => StateResponseDTO.fromModel(record),
      successApproveMessage: 'State approval request approved successfully',
      successRejectMessage: 'State approval request rejected successfully',
      failureApproveMessage: 'Failed to approve state approval request',
      failureRejectMessage: 'Failed to reject state approval request',
      errorApproveLog: 'Error approving state approval request',
      errorRejectLog: 'Error rejecting state approval request',
    });
  }

  /**
   * Method to reject a state approval request. It handles the rejection process and returns the appropriate response.
   * 
   * @param req 
   * @param res 
   * 
   * @returns Object containing the rejected state or pending approval information
   * 
   * @throws Error if the rejection process fails
   */
  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, stateMasterService.rejectApprovalRequest.bind(stateMasterService), {
      successRejectMessage: 'State approval request rejected successfully',
      failureRejectMessage: 'Failed to reject state approval request',
      errorRejectLog: 'Error rejecting state approval request',
    });
  }
/**
 * Method to update the status of a state. It checks for the state's existence and updates the status accordingly.
 * 
 * @param req 
 * @param res 
 * 
 * @returns Object containing the updated state or pending approval information
 * 
 * @throws Error if the status update process fails
 */
  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await stateMasterService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`State with id ${id} not found`);
        return;
      }

      res.sendSuccess(StateResponseDTO.fromModel(record), 'State status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus state controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update state status');
    }
  }
}

export default new StateMasterController();
