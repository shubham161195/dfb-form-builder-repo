
import { logger } from '@config/logger';
import { MaterialResponseDTO, MaterialSummaryDTO } from '@dtos/material.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import materialService from '@services/material.service';

import fileUploadService from '@services/file-upload.service';

import { Response } from 'express';
import {
  handleApprovalAwareError,
  handleEntityApprovalApprove,
  handleEntityApprovalReject,
  sendApprovalMutationResponse,
  toApprovalActor,
} from '@application/helpers/approval.helper';
import { isAlreadyInactiveError } from '@application/helpers/status.helper';


const materialImageFields = ['image_id'] as const;

async function applyMaterialImageUploads(
  req: AuthenticatedRequest
): Promise<void> {
  const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
  if (!files) {
    return;
  }

  for (const fieldName of materialImageFields) {
    const file = files[fieldName]?.[0];
    if (!file) {
      continue;
    }

    const uploaded = await fileUploadService.upload(
      {
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        prefix: 'material',
      },
      req.user?.userId
    );

    // Persist storage path/URL on the matching image* column
    req.body[fieldName] = uploaded.url || uploaded.storageKey;
  }
}


/**
 * Material Controller
 * Handles HTTP requests for material operations
 */
class MaterialController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      await applyMaterialImageUploads(req);


      const { name, image_id, status } = req.body;


      const exists = await materialService.isNameExists(name);
      if (exists) {
        res.sendConflict(`Material with name '${name}' already exists`);
        return;
      }


      const result = await materialService.create(
        {
          name,
          image_id,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MATERIAL,
        pendingMessage: 'Material creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(MaterialResponseDTO.fromModel(record), 'Material created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create material controller:');

      handleApprovalAwareError(error, res, 'Failed to create material');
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

      const result = await materialService.findAll({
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
          data: MaterialResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Materials retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll materials controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve materials');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await materialService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`Material with id ${id} not found`);
        return;
      }

      res.sendSuccess(MaterialResponseDTO.fromModel(record), 'Material retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById material controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve material');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      await applyMaterialImageUploads(req);


      const { id } = req.params;
      const { name, image_id, status } = req.body;


      if (name) {
        const exists = await materialService.isNameExists(name, Number(id));
        if (exists) {
          res.sendConflict(`Material with name '${name}' already exists`);
          return;
        }
      }


      const result = await materialService.update(
        Number(id),
        {
          name,
          image_id,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`Material with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MATERIAL,
        entityId: Number(id),
        pendingMessage: 'Material update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(MaterialResponseDTO.fromModel(record), 'Material updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update material controller:');

      handleApprovalAwareError(error, res, 'Failed to update material');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await materialService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`Material with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.MATERIAL,
        entityId: Number(id),
        pendingMessage: 'Material deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'Material deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete material controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete material');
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

      const result = await materialService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: MaterialSummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active materials retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive materials controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active materials');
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

      const { buffer, filename, rowCount } = await materialService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel material controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export materials');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await materialService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate material controller:');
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

      const result = await materialService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'Material import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile material controller:');
      const message = getErrorMessage(error) || 'Failed to import materials';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, materialService.approveApprovalRequest.bind(materialService), {
      findEntity: (entityId) => materialService.findById(entityId),
      toEntityDto: (record) => MaterialResponseDTO.fromModel(record),
      successApproveMessage: 'Material approval request approved successfully',
      successRejectMessage: 'Material approval request rejected successfully',
      failureApproveMessage: 'Failed to approve material approval request',
      failureRejectMessage: 'Failed to reject material approval request',
      errorApproveLog: 'Error approving material approval request',
      errorRejectLog: 'Error rejecting material approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, materialService.rejectApprovalRequest.bind(materialService), {
      successRejectMessage: 'Material approval request rejected successfully',
      failureRejectMessage: 'Failed to reject material approval request',
      errorRejectLog: 'Error rejecting material approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await materialService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`Material with id ${id} not found`);
        return;
      }

      res.sendSuccess(MaterialResponseDTO.fromModel(record), 'Material status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus material controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update material status');
    }
  }
}

export default new MaterialController();
