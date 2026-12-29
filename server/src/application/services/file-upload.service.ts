import prisma from '../databases/prisma/prisma.client';
import { logger } from '../config/logger';
import { RedisTTL } from '../config/redis';
import { getStorageProvider } from '../config/storage';
import redisService from '../helpers/redis.helper';
import { generateStorageKey, getFileCategory } from '../middleware/upload.middleware';
import { FileMetadata, Prisma } from '@prisma/client';
import { FileStatus } from '@application/databases/prisma/sqlite-enums';
import fileMetadataRepository from '../repositories/file-metadata.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';

const CACHE_KEYS = {
  FILE_BY_ID: (id: number) => `file:id:${id}`,
  FILE_BY_KEY: (key: string) => `file:key:${key}`,
  FILE_LIST: (options: string) => `file:list:${options}`,
  USER_FILES: (userId: number) => `file:user:${userId}`,
};

export interface FileUploadInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  size: number;
  description?: string;
  metadata?: Record<string, string | number | boolean>;
  prefix?: string;
}

export interface FileListOptions {
  page?: number;
  limit?: number;
  category?: string;
  mimeType?: string;
  status?: 'active' | 'inactive' | 'deleted';
  createdBy?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PaginatedFileResult {
  data: FileMetadata[];
  pagination: ApiPaginationMeta;
}

class FileUploadService {
  private normalizeStatus(status?: string): FileStatus {
    switch (status?.toLowerCase()) {
      case 'inactive':
        return FileStatus.INACTIVE;
      case 'deleted':
        return FileStatus.DELETED;
      default:
        return FileStatus.ACTIVE;
    }
  }

  async upload(input: FileUploadInput, userId?: number): Promise<FileMetadata> {
    const storage = getStorageProvider();
    const storageKey = generateStorageKey(input.originalName, input.prefix);
    const category = getFileCategory(input.mimeType);

    const uploadResult = await storage.upload(storageKey, input.buffer, {
      contentType: input.mimeType,
      metadata: input.metadata as Record<string, string>,
    });

    try {
      const createData = {
        originalName: input.originalName,
        storageKey,
        bucket: uploadResult.bucket,
        mimeType: input.mimeType,
        size: input.size,
        url: uploadResult.url,
        etag: uploadResult.etag || null,
        category,
        description: input.description || null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
        createdBy: userId ?? undefined,
      } as Prisma.FileMetadataCreateInput;

      const file = await fileMetadataRepository.create(createData);
      await this.invalidateCache(userId);

      logger.info({ fileId: file.id, storageKey, size: input.size }, 'File uploaded successfully');

      return file;
    } catch (error: unknown) {
      try {
        await storage.delete(storageKey);
        logger.info({ storageKey }, 'Cleaned up storage after database failure');
      } catch (cleanupError) {
        logger.error({ error: cleanupError }, 'Failed to clean up storage after upload failure');
      }
      throw error;
    }
  }

  async uploadMultiple(files: FileUploadInput[], userId?: number): Promise<FileMetadata[]> {
    const storage = getStorageProvider();
    const uploadedKeys: string[] = [];

    return prisma.$transaction(async () => {
      const results: FileMetadata[] = [];

      try {
        for (const file of files) {
          const storageKey = generateStorageKey(file.originalName, file.prefix);
          const category = getFileCategory(file.mimeType);
          const uploadResult = await storage.upload(storageKey, file.buffer, {
            contentType: file.mimeType,
            metadata: file.metadata as Record<string, string>,
          });
          uploadedKeys.push(storageKey);

          const created = await fileMetadataRepository.create({
            originalName: file.originalName,
            storageKey,
            bucket: uploadResult.bucket,
            mimeType: file.mimeType,
            size: file.size,
            url: uploadResult.url,
            etag: uploadResult.etag || null,
            category,
            description: file.description || null,
            metadata: file.metadata ? JSON.stringify(file.metadata) : null,
            createdBy: userId ?? undefined,
          } as Prisma.FileMetadataCreateInput);

          results.push(created);
        }

        await this.invalidateCache(userId);
        return results;
      } catch (error) {
        for (const key of uploadedKeys) {
          try {
            await storage.delete(key);
          } catch (cleanupError) {
            logger.error({ error: cleanupError }, 'Failed to clean up storage during rollback');
          }
        }
        throw error;
      }
    });
  }

  async findById(id: number): Promise<FileMetadata | null> {
    const cacheKey = CACHE_KEYS.FILE_BY_ID(id);
    const cached = await redisService.get<FileMetadata>(cacheKey);
    if (cached) {
      return cached;
    }

    const file = await fileMetadataRepository.findById(id);
    if (file) {
      await redisService.set(cacheKey, file, RedisTTL.MEDIUM);
    }
    return file;
  }

  async findByStorageKey(storageKey: string): Promise<FileMetadata | null> {
    const cacheKey = CACHE_KEYS.FILE_BY_KEY(storageKey);
    const cached = await redisService.get<FileMetadata>(cacheKey);
    if (cached) {
      return cached;
    }

    const file = await fileMetadataRepository.findByStorageKey(storageKey);
    if (file) {
      await redisService.set(cacheKey, file, RedisTTL.MEDIUM);
    }
    return file;
  }

  async findAll(options: FileListOptions = {}): Promise<PaginatedFileResult> {
    const {
      page = 1,
      limit = 10,
      category,
      mimeType,
      status = 'active',
      createdBy,
      sortBy = 'created_at',
      sortOrder = 'DESC',
    } = options;

    const { data, total } = await fileMetadataRepository.findWithPagination(page, limit, {
      category,
      mimeType,
      status: this.normalizeStatus(status),
      createdBy,
      sortBy,
      sortOrder,
    });

    return {
      data,
      pagination: buildPaginationMeta(page, limit, total),
    };
  }

  async update(
    id: number,
    data: Partial<Pick<FileMetadata, 'description' | 'metadata' | 'category' | 'status'>>,
    userId?: number
  ): Promise<FileMetadata | null> {
    const file = await fileMetadataRepository.findById(id);
    if (!file) {
      return null;
    }

    const updateData = {
      description: data.description,
      category: data.category,
      metadata:
        typeof data.metadata === 'string'
          ? data.metadata
          : data.metadata
            ? JSON.stringify(data.metadata)
            : undefined,
      status: data.status,
      updatedBy: userId ?? undefined,
    } as Prisma.FileMetadataUpdateInput;

    const updatedFile = await fileMetadataRepository.update(id, updateData);
    await this.invalidateSingleFileCache(id, updatedFile.storageKey);
    await this.invalidateCache(updatedFile.createdBy ?? undefined);
    logger.info({ fileId: id }, 'File metadata updated');
    return updatedFile;
  }

  async delete(id: number, userId?: number): Promise<boolean> {
    const file = await fileMetadataRepository.findById(id);
    if (!file) {
      return false;
    }

    await fileMetadataRepository.softDelete(id, userId);
    await this.invalidateSingleFileCache(id, file.storageKey);
    await this.invalidateCache(file.createdBy ?? undefined);
    logger.info({ fileId: id }, 'File soft deleted');
    return true;
  }

  async hardDelete(id: number): Promise<boolean> {
    const file = await fileMetadataRepository.findById(id);
    if (!file) {
      return false;
    }

    const storage = getStorageProvider();
    const storageKey = file.storageKey;
    const createdBy = file.createdBy;

    await fileMetadataRepository.delete(id);

    try {
      await storage.delete(storageKey);
    } catch (storageError) {
      logger.error(
        { error: storageError, storageKey },
        'Failed to delete file from storage after database deletion'
      );
    }

    await this.invalidateSingleFileCache(id, storageKey);
    await this.invalidateCache(createdBy ?? undefined);
    logger.info({ fileId: id, storageKey }, 'File hard deleted successfully');
    return true;
  }

  async getDownloadUrl(id: number, expiresIn = 3600): Promise<string | null> {
    const file = await this.findById(id);
    if (!file || file.status === FileStatus.DELETED) {
      return null;
    }

    const storage = getStorageProvider();
    return storage.getPresignedDownloadUrl(file.storageKey, expiresIn);
  }

  async getPresignedUploadUrl(
    filename: string,
    mimeType: string,
    expiresIn = 3600
  ): Promise<{ upload_url: string; storage_key: string; expires_in: number }> {
    const storage = getStorageProvider();
    const storageKey = generateStorageKey(filename);
    const uploadUrl = await storage.getPresignedUploadUrl(storageKey, {
      contentType: mimeType,
      expiresIn,
    });
    return { upload_url: uploadUrl, storage_key: storageKey, expires_in: expiresIn };
  }

  async download(id: number): Promise<{
    file: FileMetadata;
    stream: NodeJS.ReadableStream;
    contentType: string;
  } | null> {
    const file = await this.findById(id);
    if (!file || file.status === FileStatus.DELETED) {
      return null;
    }

    const storage = getStorageProvider();
    const result = await storage.download(file.storageKey);
    return {
      file,
      stream: result.body as NodeJS.ReadableStream,
      contentType: result.contentType || file.mimeType,
    };
  }

  async findByUser(
    userId: number,
    options: Omit<FileListOptions, 'createdBy'> = {}
  ): Promise<PaginatedFileResult> {
    return this.findAll({ ...options, createdBy: userId });
  }

  async exists(id: number): Promise<boolean> {
    const file = await fileMetadataRepository.findByIdMinimal(id);
    return !!file;
  }

  async getStatistics(userId?: number): Promise<{
    total_files: number;
    total_size: number;
    by_category: Record<string, { count: number; size: number }>;
  }> {
    const files = await fileMetadataRepository.findFilesForStatistics(userId);
    const byCategory: Record<string, { count: number; size: number }> = {};
    let totalSize = 0;

    for (const file of files) {
      const category = file.category || 'other';
      if (!byCategory[category]) {
        byCategory[category] = { count: 0, size: 0 };
      }
      byCategory[category].count++;
      byCategory[category].size += Number(file.size);
      totalSize += Number(file.size);
    }

    return {
      total_files: files.length,
      total_size: totalSize,
      by_category: byCategory,
    };
  }

  private async invalidateSingleFileCache(id: number, storageKey: string): Promise<void> {
    await Promise.all([
      redisService.del(CACHE_KEYS.FILE_BY_ID(id)),
      redisService.del(CACHE_KEYS.FILE_BY_KEY(storageKey)),
    ]);
  }

  private async invalidateCache(userId?: number): Promise<void> {
    if (userId) {
      await redisService.del(CACHE_KEYS.USER_FILES(userId));
    }
  }
}

export default new FileUploadService();
