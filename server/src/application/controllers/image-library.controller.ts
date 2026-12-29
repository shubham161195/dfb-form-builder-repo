
import { logger } from '@config/logger';
import { ImageLibraryResponseDTO, ImageLibrarySummaryDTO } from '@dtos/image-library.dto';
import { PendingUserCreateApprovalDTO } from '@application/dtos/approval.dto';
import { ApprovalEntityType } from '@application/constants';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import imageLibraryService from '@services/image-library.service';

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


const imageLibraryImageFields = ['image'] as const;

async function applyImageLibraryImageUploads(
  req: AuthenticatedRequest
): Promise<void> {
  const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
  if (!files) {
    return;
  }

  for (const fieldName of imageLibraryImageFields) {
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
        prefix: 'image-library',
      },
      req.user?.userId
    );

    // Persist storage path/URL on the matching image* column
    req.body[fieldName] = uploaded.url || uploaded.storageKey;
  }
}


/**
 * ImageLibrary Controller
 * Handles HTTP requests for image-library operations
 */
class ImageLibraryController {
  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      await applyImageLibraryImageUploads(req);


      const { image, status } = req.body;


      const result = await imageLibraryService.create(
        {
          image,
          status,
        },
        toApprovalActor(req)
      );

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.IMAGE_LIBRARY,
        pendingMessage: 'ImageLibrary creation submitted for approval',
        onApplied: (record) =>
          res.sendCreated(ImageLibraryResponseDTO.fromModel(record), 'ImageLibrary created successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in create image-library controller:');

      handleApprovalAwareError(error, res, 'Failed to create image-library');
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

        sort_by: sortBy = 'image',
        sort_order: sortOrder = 'ASC',
        include_approval,
        refresh = 'false',
      } = req.query;

      const result = await imageLibraryService.findAll({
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
          data: ImageLibraryResponseDTO.fromModelsWithPendingCreates(
            result.data,
            result.pendingByEntityId,
            result.pendingCreates
          ),
          pagination: {
            ...result.pagination,
            total_records: result.pagination.total_records + result.pendingCreates.length,
          },
        },
        'Image-libraries retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll image-libraries controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve image-libraries');
    }
  }

  async findById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const record = await imageLibraryService.findById(Number(id));

      if (!record) {
        res.sendNotFound(`ImageLibrary with id ${id} not found`);
        return;
      }

      res.sendSuccess(ImageLibraryResponseDTO.fromModel(record), 'ImageLibrary retrieved successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findById image-library controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve image-library');
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {

      await applyImageLibraryImageUploads(req);


      const { id } = req.params;
      const { image, status } = req.body;


      const result = await imageLibraryService.update(
        Number(id),
        {
          image,
          status,
        },
        toApprovalActor(req)
      );

      if (!result) {
        res.sendNotFound(`ImageLibrary with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.IMAGE_LIBRARY,
        entityId: Number(id),
        pendingMessage: 'ImageLibrary update submitted for approval',
        onApplied: (record) =>
          res.sendSuccess(ImageLibraryResponseDTO.fromModel(record), 'ImageLibrary updated successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in update image-library controller:');

      handleApprovalAwareError(error, res, 'Failed to update image-library');
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await imageLibraryService.delete(Number(id), toApprovalActor(req));

      if (!result) {
        res.sendNotFound(`ImageLibrary with id ${id} not found`);
        return;
      }

      sendApprovalMutationResponse(res, result, {
        entityType: ApprovalEntityType.IMAGE_LIBRARY,
        entityId: Number(id),
        pendingMessage: 'ImageLibrary deletion submitted for approval',
        onApplied: () => res.sendSuccess(null, 'ImageLibrary deleted successfully'),
      });
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in delete image-library controller:');
      const message = getErrorMessage(error);

      if (isAlreadyInactiveError(message)) {
        res.sendConflict(message);
        return;
      }
      handleApprovalAwareError(error, res, 'Failed to delete image-library');
    }
  }

  async findAllActive(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        limit,
        search,
        sort_by: sortBy = 'image',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const result = await imageLibraryService.findAllActive({
        page: Number(page),
        limit: Number(per_page ?? limit ?? 10),
        search: search as string | undefined,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      });

      res.sendSuccess(
        {
          data: ImageLibrarySummaryDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Active image-libraries retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAllActive image-libraries controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve active image-libraries');
    }
  }

  async exportExcel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        search,
        status,

        sort_by: sortBy = 'image',
        sort_order: sortOrder = 'ASC',
      } = req.query;

      const { buffer, filename, rowCount } = await imageLibraryService.exportToExcel({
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
      logger.error({ error: error }, 'Error in exportExcel image-library controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to export image-libraries');
    }
  }

  async downloadImportTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const format = ((req.query.format as string) || 'csv') === 'xlsx' ? 'xlsx' : 'csv';
      const { buffer, contentType, filename } = await imageLibraryService.getImportTemplate(format);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: unknown) {
      logger.error({ error }, 'Error in downloadImportTemplate image-library controller:');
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

      const result = await imageLibraryService.importFromFile(
        file.buffer,
        file.originalname || 'import.csv',
        toApprovalActor(req)
      );
      res.sendSuccess(result, 'ImageLibrary import completed');
    } catch (error: unknown) {
      logger.error({ error }, 'Error in importFile image-library controller:');
      const message = getErrorMessage(error) || 'Failed to import image-libraries';
      if (/exceeds maximum|Missing required headers|Invalid file/i.test(message)) {
        res.sendBadRequest(message);
        return;
      }
      res.sendServerError(message);
    }
  }


  async approveApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalApprove(req, res, imageLibraryService.approveApprovalRequest.bind(imageLibraryService), {
      findEntity: (entityId) => imageLibraryService.findById(entityId),
      toEntityDto: (record) => ImageLibraryResponseDTO.fromModel(record),
      successApproveMessage: 'ImageLibrary approval request approved successfully',
      successRejectMessage: 'ImageLibrary approval request rejected successfully',
      failureApproveMessage: 'Failed to approve image-library approval request',
      failureRejectMessage: 'Failed to reject image-library approval request',
      errorApproveLog: 'Error approving image-library approval request',
      errorRejectLog: 'Error rejecting image-library approval request',
    });
  }

  async rejectApproval(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleEntityApprovalReject(req, res, imageLibraryService.rejectApprovalRequest.bind(imageLibraryService), {
      successRejectMessage: 'ImageLibrary approval request rejected successfully',
      failureRejectMessage: 'Failed to reject image-library approval request',
      errorRejectLog: 'Error rejecting image-library approval request',
    });
  }

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const record = await imageLibraryService.updateStatus(Number(id), status, req.user?.userId);
      if (!record) {
        res.sendNotFound(`ImageLibrary with id ${id} not found`);
        return;
      }

      res.sendSuccess(ImageLibraryResponseDTO.fromModel(record), 'ImageLibrary status updated successfully');
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in updateStatus image-library controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to update image-library status');
    }
  }
}

export default new ImageLibraryController();
