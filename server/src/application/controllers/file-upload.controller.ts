import fileUploadService, { FileUploadInput, FileListOptions } from '@services/file-upload.service';
import { FileResponseDTO } from '@dtos/file.dto';
import { Request, Response, NextFunction } from 'express';

/**
 * Sanitize a user-supplied filename before placing it in a Content-Disposition
 * header. Strips quotes, backslashes, and control characters (incl. CR/LF) so
 * the value cannot break out of the quoted string or inject extra headers.
 */
function sanitizeHeaderFilename(name: string): string {
  const cleaned = (name || '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\r\n"\\\x00-\x1f]/g, '_')
    .slice(0, 255)
    .trim();
  return cleaned || 'download';
}

/**
 * File Upload Controller
 * Handles HTTP requests for file upload operations
 */
class FileUploadController {
  /**
   * List all files with pagination
   */
  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        page,
        per_page,
        limit,
        category,
        mime_type,
        status,
        sort_by: sortBy = 'created_at',
        sort_order: sortOrder = 'ASC',
      } = req.query;
      const perPage = per_page ?? limit;
      const options: FileListOptions = {
        page: page ? parseInt(page as string, 10) : 1,
        limit: perPage ? parseInt(perPage as string, 10) : 10,
        category: category as string,
        mimeType: mime_type as string,
        status: status as 'active' | 'inactive' | 'deleted',
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'ASC' | 'DESC',
      };

      const result = await fileUploadService.findAll(options);
      res.sendSuccess(
        {
          data: FileResponseDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Files retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user's files
   */
  async findMyFiles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.sendUnauthorized('User not authenticated');
        return;
      }

      const options: FileListOptions = {
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: Number(req.query.per_page ?? req.query.limit ?? 10),
        category: req.query.category as string,
        status: req.query.status as 'active' | 'inactive' | 'deleted',
      };

      const result = await fileUploadService.findByUser(userId, options);
      res.sendSuccess(
        {
          data: FileResponseDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'User files retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get storage statistics
   */
  async getStatistics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.query.for_user === 'true' ? req.user?.userId : undefined;
      const statistics = await fileUploadService.getStatistics(userId);
      res.sendSuccess(statistics, 'Statistics retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get file by ID
   */
  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const file = await fileUploadService.findById(id);

      if (!file) {
        res.sendNotFound('File not found');
        return;
      }

      res.sendSuccess(FileResponseDTO.fromModel(file), 'File retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Download file content
   */
  async download(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const result = await fileUploadService.download(id);

      if (!result) {
        res.sendNotFound('File not found');
        return;
      }

      // Force download and disable MIME sniffing: the stored content type is
      // ultimately derived from client-supplied data, so an SVG/HTML file must
      // never be rendered inline (stored XSS).
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeHeaderFilename(result.file.originalName)}"`
      );
      result.stream.pipe(res);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get presigned download URL
   */
  async getDownloadUrl(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const expiresIn = req.query.expires_in
        ? parseInt(req.query.expires_in as string, 10)
        : 3600;

      const url = await fileUploadService.getDownloadUrl(id, expiresIn);

      if (!url) {
        res.sendNotFound('File not found');
        return;
      }

      res.sendSuccess({ url, expires_in: expiresIn }, 'Download URL generated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Upload a single file
   */
  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        res.sendBadRequest('No file uploaded');
        return;
      }

      // Parse metadata if provided and not empty
      let parsedMetadata: Record<string, any> | undefined;
      if (req.body.metadata && req.body.metadata.trim()) {
        try {
          parsedMetadata = JSON.parse(req.body.metadata);
        } catch {
          res.sendBadRequest('Invalid metadata format. Must be valid JSON.');
          return;
        }
      }

      const input: FileUploadInput = {
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        description: req.body.description || undefined,
        metadata: parsedMetadata,
        prefix: req.body.prefix || undefined,
      };

      const file = await fileUploadService.upload(input, req.user?.userId);
      res.sendCreated(FileResponseDTO.fromModel(file), 'File uploaded successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Upload multiple files
   */
  async uploadMultiple(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        res.sendBadRequest('No files uploaded');
        return;
      }

      const inputs: FileUploadInput[] = files.map((file) => ({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        prefix: req.body.prefix,
      }));

      const uploadedFiles = await fileUploadService.uploadMultiple(inputs, req.user?.userId);
      res.sendCreated(
        FileResponseDTO.fromModels(uploadedFiles),
        `${uploadedFiles.length} files uploaded successfully`
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get presigned upload URL
   */
  async getPresignedUploadUrl(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { filename, mime_type, expires_in } = req.body;
      const result = await fileUploadService.getPresignedUploadUrl(
        filename,
        mime_type,
        expires_in || 3600
      );

      res.sendSuccess(result, 'Upload URL generated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update file metadata
   */
  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const { description, metadata, category, status } = req.body;

      const file = await fileUploadService.update(
        id,
        { description, metadata, category, status },
        req.user?.userId
      );

      if (!file) {
        res.sendNotFound('File not found');
        return;
      }

      res.sendSuccess(FileResponseDTO.fromModel(file), 'File updated successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Soft delete file
   */
  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const deleted = await fileUploadService.delete(id, req.user?.userId);

      if (!deleted) {
        res.sendNotFound('File not found');
        return;
      }

      res.sendSuccess(null, 'File deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Hard delete file (permanent)
   */
  async hardDelete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const deleted = await fileUploadService.hardDelete(id);

      if (!deleted) {
        res.sendNotFound('File not found');
        return;
      }

      res.sendSuccess(null, 'File permanently deleted');
    } catch (error) {
      next(error);
    }
  }
}

export default new FileUploadController();
