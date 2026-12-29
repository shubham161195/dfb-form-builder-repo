
import { logger } from '@config/logger';
import { CafeRecipeResponseDTO, CafeRecipeSummaryDTO } from '@dtos/cafe-recipe.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import cafeRecipeService from '@services/cafe-recipe.service';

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
 * CafeRecipe Controller
 * Handles HTTP requests for cafeRecipe operations
 */
class CafeRecipeController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { recipe_name, recipe_id, sku_name, details, preparation_steps, ingredient_name, quantity, unit, compliance_certificate, version_no, status } = req.body;


      const result = await cafeRecipeService.create(
        {
          recipe_name,
          recipe_id,
          sku_name,
          details,
          preparation_steps,
          ingredient_name,
          quantity,
          unit,
          compliance_certificate,
          version_no,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CAFE_RECIPE,
        pendingMessage: 'CafeRecipe creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(CafeRecipeResponseDTO.fromModel(record), 'CafeRecipe created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create cafeRecipe controller:');

      handleApprovalAwareError(error, res, 'Failed to create cafeRecipe');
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

        sort_by: sortBy = 'recipe_name',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await cafeRecipeService.findAll({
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
          data: CafeRecipeResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'CafeRecipes retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll cafeRecipes controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve cafeRecipes');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await cafeRecipeService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`CafeRecipe with id ${id} not found`);
        return;
      }

      res.sendSuccess(CafeRecipeResponseDTO.fromModel(record), 'CafeRecipe retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById cafeRecipe controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve cafeRecipe');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      const { id } = req.params;
      const { recipe_name, recipe_id, sku_name, details, preparation_steps, ingredient_name, quantity, unit, compliance_certificate, version_no, status } = req.body;


      const result = await cafeRecipeService.update(
        Number(id),
        {
          recipe_name,
          recipe_id,
          sku_name,
          details,
          preparation_steps,
          ingredient_name,
          quantity,
          unit,
          compliance_certificate,
          version_no,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`CafeRecipe with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CAFE_RECIPE,
        entityId: Number(id),
        pendingMessage: 'CafeRecipe update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(CafeRecipeResponseDTO.fromModel(record), 'CafeRecipe updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update cafeRecipe controller:');

      handleApprovalAwareError(error, res, 'Failed to update cafeRecipe');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await cafeRecipeService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`CafeRecipe with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.CAFE_RECIPE,
        entityId: Number(id),
        pendingMessage: 'CafeRecipe deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'CafeRecipe deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete cafeRecipe controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete cafeRecipe');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,

        sort_by: sortBy = 'recipe_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await cafeRecipeService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,

        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: CafeRecipeSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active cafeRecipes retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive cafeRecipes controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active cafeRecipes');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'recipe_name',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await cafeRecipeService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel cafeRecipe controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export cafeRecipes');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await cafeRecipeService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate cafeRecipe controller:');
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

      const result = await cafeRecipeService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'CafeRecipe import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile cafeRecipe controller:');
      const message = getErrorMessage(error) || 'Failed to import cafeRecipes';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, cafeRecipeService.approveApprovalRequest.bind(cafeRecipeService), {
      findEntity: (entityId) => cafeRecipeService.findById(entityId),
      toEntityDto: (record) => CafeRecipeResponseDTO.fromModel(record),
      successApproveMessage: 'CafeRecipe approval request approved successfully',
      successRejectMessage: 'CafeRecipe approval request rejected successfully',
      failureApproveMessage: 'Failed to approve cafeRecipe approval request',
      failureRejectMessage: 'Failed to reject cafeRecipe approval request',
      errorApproveLog: 'Error approving cafeRecipe approval request',
      errorRejectLog: 'Error rejecting cafeRecipe approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, cafeRecipeService.rejectApprovalRequest.bind(cafeRecipeService), {
      successRejectMessage: 'CafeRecipe approval request rejected successfully',
      failureRejectMessage: 'Failed to reject cafeRecipe approval request',
      errorRejectLog: 'Error rejecting cafeRecipe approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await cafeRecipeService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`CafeRecipe with id ${id} not found`);
        return;
      }

      res.sendSuccess(CafeRecipeResponseDTO.fromModel(record), 'CafeRecipe status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus cafeRecipe controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update cafeRecipe status');
    }
  }
}

export default new CafeRecipeController();
