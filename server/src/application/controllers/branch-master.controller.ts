'use strict';

import { logger } from '@config/logger';
import { BranchResponseDTO, BranchSummaryDTO, BranchTreeDTO } from '@dtos/branch.dto';
import { MenuCardResponseDTO } from '@dtos/menu-card.dto';
import {
  ApprovalRequestDTO,
  PendingUserCreateApprovalDTO,
} from '@application/dtos/approval.dto';
import {
  BranchVendorAssignmentListDTO,
  BranchVendorAssignmentMutationDTO,
} from '@application/dtos/branch-vendor-assignment.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import branchMasterService from '@services/branch-master.service';
import { Response } from 'express';
import {
  handleApprovalAwareError,
  handleEntityApprovalReject,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { isAlreadyInactiveError } from '@application/helpers/status.helper';

/**
 * Branch Master Controller
 */
class BranchMasterController {
  /**
   * Method to create a new branch. Validates branch code uniqueness, location chain, and parent hierarchy.
   *
   * @param req
   * @param res
   *
   * @returns object containing the created branch or pending approval information
   */
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        branch_name,
        branch_code,
        address,
        contact_no,
        state_id,
        district_id,
        city_id,
        parent_id,
        status,
        pin,
        lat,
        long,
        ro_type_id,
        ro_ownership_type_id,
        menu_card_id,
        account_name,
        account_number,
        ifsc,
        upi_id
      } = req.body;

      const codeExists = await branchMasterService.isBranchCodeExists(branch_code);
      if (codeExists) {
        res.sendConflict(`Branch with code '${branch_code}' already exists`);
        return;
      }

      const result = await branchMasterService.create(
        {
          branch_name,
          branch_code: branch_code.toUpperCase(),
          address,
          contact_no,
          state_id,
          district_id,
          city_id,
          parent_id,
          status,
          pin,
          lat,
          long,
          ro_type_id,
          ro_ownership_type_id,
          menu_card_id,
          account_name,
          account_number,
          ifsc,
          upi_id
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BRANCH,
        pendingMessage: 'Branch creation submitted for approval',
        onApplied: (branch) =>
          res.sendCreated(BranchResponseDTO.fromModel(branch), 'Branch created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create branch controller:');
      const message = getErrorMessage(error);
      if (
        message.includes('Parent branch') ||
        message.includes('circular reference') ||
        message.includes('own parent') ||
        message.includes('State with id') ||
        message.includes('District') ||
        message.includes('City') ||
        message.includes('RO type') ||
        message.includes('RO ownership type') ||
        message.includes('Menu card') ||
        message.includes('must all be provided')
      ) {
        res.sendBadRequest(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to create branch');
    }
  }

  /**
   * Method to retrieve all branches with optional filtering, sorting, and pagination.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of branches, pending creates, and pagination info
   */
  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        status,
        parent_id,
        state_id,
        district_id,
        city_id,
        sort_by: sortBy = 'branch_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await branchMasterService.findAll(
        {
          page: Number(page),
          limit: Number(per_page ?? limit ?? 10),
          search: search as string,
          status: status as 'active' | 'inactive',
          parentId: parent_id !== undefined ? Number(parent_id) : undefined,
          stateId: state_id !== undefined ? Number(state_id) : undefined,
          districtId: district_id !== undefined ? Number(district_id) : undefined,
          cityId: city_id !== undefined ? Number(city_id) : undefined,
          sortBy: sortBy as string,
          sortOrder: sortOrder as 'ASC' | 'DESC',
          includeApproval: include_approval !== 'false',
          skipCache: refresh === 'true' || refresh === '1',
        },
        toApprovalActor(req)
      );

      res.sendSuccess(
        {
          data: BranchResponseDTO.fromModelsWithPendingCreates(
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
        'Branches retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll branches controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve branches');
    }
  }

  /**
   * Method to retrieve a branch by its ID.
   *
   * @param req
   * @param res
   *
   * @returns object containing the branch details or a not found response
   */
  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const branch = await branchMasterService.findById(Number(id), toApprovalActor(req));

      if (!branch) {
        res.sendNotFound(`Branch with id ${id} not found`);
        return;
      }

      res.sendSuccess(BranchResponseDTO.fromModel(branch), 'Branch retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById branch controller:');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      res.sendServerError(message || 'Failed to retrieve branch');
    }
  }

  /**
   * Method to update an existing branch. Validates branch code, location chain, and parent hierarchy.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated branch or pending approval information
   */
  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const {
        branch_name,
        branch_code,
        address,
        contact_no,
        state_id,
        district_id,
        city_id,
        parent_id,
        status,
        pin,
        lat,
        long,
        ro_type_id,
        ro_ownership_type_id,
        menu_card_id,
        account_name,
        account_number,
        ifsc,
        upi_id,
      } = req.body;

      if (branch_code) {
        const codeExists = await branchMasterService.isBranchCodeExists(branch_code, Number(id));
        if (codeExists) {
          res.sendConflict(`Branch with code '${branch_code}' already exists`);
          return;
        }
      }

      const result = await branchMasterService.update(
        Number(id),
        {
          branch_name,
          branch_code: branch_code?.toUpperCase(),
          address,
          contact_no,
          state_id,
          district_id,
          city_id,
          parent_id,
          status,
          pin,
          lat,
          long,
          ro_type_id,
          ro_ownership_type_id,
          menu_card_id,
          account_name,
          account_number,
          ifsc,
          upi_id,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`Branch with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BRANCH,
        entityId: Number(id),
        pendingMessage: 'Branch update submitted for approval',
        onApplied: (branch) =>
          res.sendSuccess(BranchResponseDTO.fromModel(branch), 'Branch updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update branch controller:');
      const message = getErrorMessage(error);
      if (
        message.includes('Parent branch') ||
        message.includes('circular reference') ||
        message.includes('own parent') ||
        message.includes('State with id') ||
        message.includes('District') ||
        message.includes('City') ||
        message.includes('RO type') ||
        message.includes('RO ownership type') ||
        message.includes('Menu card') ||
        message.includes('must all be provided')
      ) {
        res.sendBadRequest(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to update branch');
    }
  }

  /**
   * Method to delete an existing branch. Rejects deletion when the branch has children.
   *
   * @param req
   * @param res
   *
   * @returns object containing the deleted branch or pending approval information
   */
  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await branchMasterService.delete(Number(id), toApprovalActor(req));
      if (!result) {
        res.sendNotFound(`Branch with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BRANCH,
        entityId: Number(id),
        pendingMessage: 'Branch deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'Branch deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete branch controller:');
      const message = getErrorMessage(error);
      if (message.includes('children')) {
        res.sendBadRequest(message);
        return;
      }
      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete branch');
    }
  }

  /**
   * Method to retrieve the branch hierarchy as a tree structure.
   *
   * @param req
   * @param res
   *
   * @returns object containing the branch tree
   */
  async findBranchTree(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.active_only !== 'false';
      const tree = await branchMasterService.findBranchTree(toApprovalActor(req), activeOnly);
      res.sendSuccess(BranchTreeDTO.fromTreeNodes(tree), 'Branch tree retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in findBranchTree controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve branch tree');
    }
  }

  /**
   * Method to retrieve direct child branches of a parent branch.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of child branches
   */
  async findChildren(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const activeOnly = req.query.include_inactive !== 'true';

      const children = await branchMasterService.findChildren(
        Number(id),
        toApprovalActor(req),
        activeOnly
      );
      res.sendSuccess(
        BranchResponseDTO.fromModels(children),
        'Branch children retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in findChildren branch controller:');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      res.sendServerError(message || 'Failed to retrieve branch children');
    }
  }

  /**
   * Method to retrieve all descendant branches of a parent branch.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of descendant branches
   */
  async findAllDescendants(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const activeOnly = req.query.include_inactive !== 'true';

      const descendants = await branchMasterService.findAllDescendants(
        Number(id),
        toApprovalActor(req),
        activeOnly
      );
      res.sendSuccess(
        BranchResponseDTO.fromModels(descendants),
        'Branch descendants retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in findAllDescendants branch controller:');
      const message = getErrorMessage(error);
      if (message.includes('not found')) {
        res.sendNotFound(message);
        return;
      }
      res.sendServerError(message || 'Failed to retrieve branch descendants');
    }
  }

  /**
   * Method to retrieve the menu card for the logged-in user's first assigned branch.
   *
   * @param req
   * @param res
   *
   * @returns object containing the menu card linked to branches[0]
   */
  async findMenuCardForLoggedInUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const menuCard = await branchMasterService.findMenuCardForLoggedInUser(
        req.user!.userId,
        toApprovalActor(req)
      );

      res.sendSuccess(
        MenuCardResponseDTO.fromModel(menuCard),
        'Menu card retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in findMenuCardForLoggedInUser branch controller:');
      const message = getErrorMessage(error);
      if (
        message.includes('not found') ||
        message.includes('No menu card assigned') ||
        message.includes('No branch assigned')
      ) {
        res.sendNotFound(message);
        return;
      }
      res.sendServerError(message || 'Failed to retrieve menu card for user branch');
    }
  }

  /**
   * Method to retrieve root branches with no parent.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of root branches
   */
  async findRootBranches(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const branches = await branchMasterService.findRootBranches(toApprovalActor(req), true);
      res.sendSuccess(
        BranchSummaryDTO.fromModels(branches),
        'Root branches retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in findRootBranches controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve root branches');
    }
  }

  /**
   * Method to retrieve all active branches accessible to the caller.
   *
   * @param req
   * @param res
   *
   * @returns object containing the list of active branches
   */
  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        parent_id,
        state_id,
        district_id,
        city_id,
        sort_by: sortBy = 'branch_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await branchMasterService.listActive(toApprovalActor(req), {
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        parentId: parent_id !== undefined ? Number(parent_id) : undefined,
        stateId: state_id !== undefined ? Number(state_id) : undefined,
        districtId: district_id !== undefined ? Number(district_id) : undefined,
        cityId: city_id !== undefined ? Number(city_id) : undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: BranchSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active branches retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive branches controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active branches');
    }
  }

  /**
   * Method to assign vendor SKUs and materials to branches.
   */
  async assignVendor(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { vendor_sku, vendor_material } = req.body;
      const result = await branchMasterService.assignVendor(
        { vendor_sku, vendor_material },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
        pendingMessage: 'Branch vendor assignment submitted for approval',
        onApplied: (data) =>
          res.sendCreated(
            new BranchVendorAssignmentMutationDTO(data),
            'Branch vendor assignment created successfully'
          ),
      });
    } catch (error: unknown) {
      logger.error({ error }, 'Error in assignVendor branch controller:');
      handleApprovalAwareError(error, res, 'Failed to assign branch vendor sku/material');
    }
  }

  /**
   * Method to list branch vendor SKU and material assignments.
   */
  async listVendorAssignments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        branch_id,
        vendor_sku_id,
        vendor_material_id,
      } = req.query;

      const result = await branchMasterService.listVendorAssignments({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        branch_id: branch_id !== undefined ? Number(branch_id) : undefined,
        vendor_sku_id: vendor_sku_id !== undefined ? Number(vendor_sku_id) : undefined,
        vendor_material_id:
          vendor_material_id !== undefined ? Number(vendor_material_id) : undefined,
      });

      res.sendSuccess(
        {
          ...new BranchVendorAssignmentListDTO(result.vendor_sku, result.vendor_material),
          pagination: result.pagination,
        },
        'Branch vendor assignments retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error in listVendorAssignments branch controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve branch vendor assignments');
    }
  }

  /**
   * Method to update (replace) branch vendor SKU and material assignments.
   */
  async updateVendorAssignments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { vendor_sku, vendor_material } = req.body;
      const result = await branchMasterService.updateVendorAssignments(
        { vendor_sku, vendor_material },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
        pendingMessage: 'Branch vendor assignment update submitted for approval',
        onApplied: (data) =>
          res.sendSuccess(
            new BranchVendorAssignmentMutationDTO(data),
            'Branch vendor assignment updated successfully'
          ),
      });
    } catch (error: unknown) {
      logger.error({ error }, 'Error in updateVendorAssignments branch controller:');
      handleApprovalAwareError(error, res, 'Failed to update branch vendor assignments');
    }
  }

  /**
   * Method to delete branch vendor SKU and material assignments.
   */
  async deleteVendorAssignments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { vendor_sku, vendor_material } = req.body;
      const result = await branchMasterService.deleteVendorAssignments(
        { vendor_sku, vendor_material },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
        pendingMessage: 'Branch vendor assignment deletion submitted for approval',
        onApplied: (data) =>
          res.sendSuccess(
            new BranchVendorAssignmentMutationDTO(data),
            'Branch vendor assignment deleted successfully'
          ),
      });
    } catch (error: unknown) {
      logger.error({ error }, 'Error in deleteVendorAssignments branch controller:');
      handleApprovalAwareError(error, res, 'Failed to delete branch vendor assignments');
    }
  }

  /**
   * Method to approve a branch vendor assignment approval request.
   */
  async approveVendorAssignmentRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await branchMasterService.approveVendorAssignmentRequest(
        Number(req.params.requestId),
        toApprovalActor(req),
        req.body.comment
      );

      res.sendSuccess(
        ApprovalRequestDTO.fromModel(request),
        'Branch vendor assignment approval request approved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error approving branch vendor assignment approval request');
      handleApprovalAwareError(
        error,
        res,
        'Failed to approve branch vendor assignment approval request'
      );
    }
  }

  /**
   * Method to reject a branch vendor assignment approval request.
   */
  async rejectVendorAssignmentRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(
      req,
      res,
      branchMasterService.rejectVendorAssignmentRequest.bind(branchMasterService),
      {
        successRejectMessage: 'Branch vendor assignment approval request rejected successfully',
        failureRejectMessage: 'Failed to reject branch vendor assignment approval request',
        errorRejectLog: 'Error rejecting branch vendor assignment approval request',
      }
    );
  }

  /**
   * Method to approve a branch approval request (BRANCH or BRANCH_VENDOR_ASSIGNMENT).
   *
   * @param req
   * @param res
   *
   * @returns object containing the approved branch or pending approval information
   */
  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await branchMasterService.approveApprovalRequest(
        Number(req.params.requestId),
        toApprovalActor(req),
        req.body.comment
      );

      if (request.entityType === ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT) {
        res.sendSuccess(
          ApprovalRequestDTO.fromModel(request),
          'Branch vendor assignment approval request approved successfully'
        );
        return;
      }

      const entityId = request.entityId;
      if (entityId) {
        const entity = await branchMasterService.findById(entityId, toApprovalActor(req));
        if (entity) {
          res.sendSuccess(
            BranchResponseDTO.fromModel(entity),
            'Branch approval request approved successfully'
          );
          return;
        }
      }

      res.sendSuccess(
        ApprovalRequestDTO.fromModel(request),
        'Branch approval request approved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error }, 'Error approving branch approval request');
      handleApprovalAwareError(error, res, 'Failed to approve branch approval request');
    }
  }

  /**
   * Method to reject a branch approval request.
   *
   * @param req
   * @param res
   *
   * @returns object containing the rejection result
   */
  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(
      req,
      res,
      branchMasterService.rejectApprovalRequest.bind(branchMasterService),
      {
        successRejectMessage: 'Branch approval request rejected successfully',
        failureRejectMessage: 'Failed to reject branch approval request',
        errorRejectLog: 'Error rejecting branch approval request',
      }
    );
  }

  /**
   * Method to update the status of a branch.
   *
   * @param req
   * @param res
   *
   * @returns object containing the updated branch or pending approval information
   */
  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const result = await branchMasterService.updateStatus(
        Number(id),
        status,
        toApprovalActor(req)
      );
      if (!result) {
        res.sendNotFound(`Branch with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.BRANCH,
        entityId: Number(id),
        pendingMessage: 'Branch status update submitted for approval',
        onApplied: (branch) =>
          res.sendSuccess(
            BranchResponseDTO.fromModel(branch),
            'Branch status updated successfully'
          ),
      });
    } catch (error: unknown) {
      logger.error({ error }, 'Error in updateStatus branch controller:');
      const message = getErrorMessage(error);
      if (message.includes('Cannot deactivate')) {
        res.sendBadRequest(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to update branch status');
    }
  }

  /**
   * Export branches to Excel
   * GET /api/v1/branches/export/excel
   */
  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,
        parent_id,
        state_id,
        district_id,
        city_id,
        sort_by: sortBy = 'branch_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await branchMasterService.exportToExcel(
        {
          search: search as string | undefined,
          status: status as 'active' | 'inactive' | undefined,
          parentId: parent_id !== undefined ? Number(parent_id) : undefined,
          stateId: state_id !== undefined ? Number(state_id) : undefined,
          districtId: district_id !== undefined ? Number(district_id) : undefined,
          cityId: city_id !== undefined ? Number(city_id) : undefined,
          sortBy: sortBy as string,
          sortOrder: sortOrder as 'ASC' | 'DESC',
        },
        toApprovalActor(req)
      );

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('X-Export-Row-Count', String(rowCount));
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in exportExcel branch controller');
      res.sendServerError(getErrorMessage(error) || 'Failed to export branches');
    }
  }

  /**
   * Method to download a branch import template file.
   *
   * @param req
   * @param res
   *
   * @returns CSV or Excel import template file
   */
  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = req.query.format === 'xlsx' ? 'xlsx' : 'csv';
      const template = await branchMasterService.getImportTemplate(format);
      res.setHeader('Content-Type', template.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${template.filename}"`);
      res.send(template.buffer);
    } catch (error) {
      res.sendServerError(getErrorMessage(error) || 'Failed to download import template');
    }
  }

  /**
   * Method to import branches from an uploaded CSV or Excel file.
   *
   * @param req
   * @param res
   *
   * @returns object containing import summary counts and errors
   */
  async importFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.file?.buffer) return void res.sendBadRequest('Import file is required (field name: file)');
      const result = await branchMasterService.importFromFile(
        req.file.buffer, req.file.originalname || 'import.csv', toApprovalActor(req)
      );
      res.sendSuccess(result, 'Branch import completed');
    } catch (error) {
      const message = getErrorMessage(error) || 'Failed to import branches';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) return void res.sendBadRequest(message);
      res.sendServerError(message);
    }
  }
}

export default new BranchMasterController();
