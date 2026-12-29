/**
 * File Metadata Repository
 * Data access layer for uploaded file metadata and storage tracking.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { FileMetadata, Prisma } from '@prisma/client';
import { FileStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/file-metadata-search.json';
const FALLBACK_SEARCH_FIELDS = ['originalName', 'category', 'description'] as const;
const SEARCH_FIELD_ALLOWLIST = ['originalName', 'category', 'description'] as const;

/** Repository for file metadata CRUD and reporting queries */
export class FileMetadataRepository extends BaseRepository<FileMetadata> {
  /** Initialize repository against the fileMetadata Prisma model */
  constructor() {
    super('fileMetadata');
  }

  /**
   * Find file by storage key
   */
  async findByStorageKey(storageKey: string): Promise<FileMetadata | null> {
    try {
      return await prisma.fileMetadata.findUnique({
        where: { storageKey },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding file by storage key:');
      throw error;
    }
  }

  /**
   * Find files by bucket
   */
  async findByBucket(bucket: string, status?: FileStatus) {
    try {
      const where: Prisma.FileMetadataWhereInput = { bucket };

      if (status) {
        where.status = status;
      }

      return await prisma.fileMetadata.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding files by bucket:');
      throw error;
    }
  }

  /**
   * Find files by category
   */
  async findByCategory(category: string, status?: FileStatus) {
    try {
      const where: Prisma.FileMetadataWhereInput = { category };

      if (status) {
        where.status = status;
      }

      return await prisma.fileMetadata.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding files by category:');
      throw error;
    }
  }

  /**
   * Find files by creator
   */
  async findByCreatedBy(userId: number, status?: FileStatus) {
    try {
      const where: Prisma.FileMetadataWhereInput = { createdBy: userId };

      if (status) {
        where.status = status;
      }

      return await prisma.fileMetadata.findMany({
        where,
        include: {
          createdByUser: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding files by creator:');
      throw error;
    }
  }

  /**
   * Find files with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: any) {
    try {
      const skip = (page - 1) * limit;
      const where: Prisma.FileMetadataWhereInput = {};

      if (filter?.search) {
        where.OR = await buildSearchOrFromJson<Prisma.FileMetadataWhereInput>({
          configKey: SEARCH_CONFIG_KEY,
          fallbackFields: FALLBACK_SEARCH_FIELDS,
          allowlist: SEARCH_FIELD_ALLOWLIST,
          search: filter.search,
        });
      }

      if (filter?.status) {
        where.status = filter.status;
      }

      if (filter?.bucket) {
        where.bucket = filter.bucket;
      }

      if (filter?.category) {
        where.category = filter.category;
      }

      if (filter?.mimeType) {
        where.mimeType = filter.mimeType;
      }

      if (filter?.createdBy) {
        where.createdBy = filter.createdBy;
      }

      const sortOrder = (
        filter?.sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc'
      ) as Prisma.SortOrder;
      const sortField =
        filter?.sortBy === 'created_at' ? 'createdAt' : (filter?.sortBy ?? 'createdAt');
      const orderBy = { [sortField]: sortOrder } as Prisma.FileMetadataOrderByWithRelationInput;

      const [data, total] = await Promise.all([
        prisma.fileMetadata.findMany({
          where,
          skip,
          take: limit,
          include: {
            createdByUser: {
              select: { id: true, name: true, email: true },
            },
            updatedByUser: {
              select: { id: true, name: true, email: true },
            },
          },
          orderBy,
        }),
        prisma.fileMetadata.count({ where }),
      ]);

      return {
        data,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (error) {
      logger.error({ error }, 'Error finding files with pagination:');
      throw error;
    }
  }

  /**
   * Create file metadata
   */
  async create(data: Prisma.FileMetadataCreateInput): Promise<FileMetadata> {
    try {
      return await prisma.fileMetadata.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating file metadata:');
      throw error;
    }
  }

  /**
   * Update file metadata
   */
  async update(id: number, data: Prisma.FileMetadataUpdateInput): Promise<FileMetadata> {
    try {
      return await prisma.fileMetadata.update({
        where: { id },
        data,
      });
    } catch (error) {
      logger.error({ error }, 'Error updating file metadata:');
      throw error;
    }
  }

  /**
   * Mark file as inactive (soft delete)
   */
  async deactivate(id: number): Promise<FileMetadata> {
    try {
      return await prisma.fileMetadata.update({
        where: { id },
        data: { status: FileStatus.INACTIVE },
      });
    } catch (error) {
      logger.error({ error }, 'Error deactivating file:');
      throw error;
    }
  }

  /**
   * Mark file as deleted
   */
  async softDelete(id: number, userId?: number): Promise<FileMetadata> {
    try {
      return await prisma.fileMetadata.update({
        where: { id },
        data: {
          status: FileStatus.DELETED,
          updatedBy: userId ?? undefined,
        },
      });
    } catch (error) {
      logger.error({ error }, 'Error soft deleting file:');
      throw error;
    }
  }

  /**
   * Find file by ID returning only the primary key
   */
  async findByIdMinimal(id: number): Promise<{ id: number } | null> {
    try {
      return await prisma.fileMetadata.findUnique({
        where: { id },
        select: { id: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding file by id minimal:');
      throw error;
    }
  }

  /**
   * Find active files used for dashboard statistics
   */
  async findFilesForStatistics(userId?: number) {
    try {
      const where: Prisma.FileMetadataWhereInput = {
        status: FileStatus.ACTIVE,
      };
      if (userId) {
        where.createdBy = userId;
      }

      return await prisma.fileMetadata.findMany({
        where,
        select: { category: true, size: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding files for statistics:');
      throw error;
    }
  }

  /**
   * Get total file size
   */
  async getTotalSize(where?: Prisma.FileMetadataWhereInput): Promise<number> {
    try {
      const files = await prisma.fileMetadata.findMany({
        where,
        select: { size: true },
      });

      return files.reduce((total, file) => total + file.size, 0);
    } catch (error) {
      logger.error({ error }, 'Error getting total file size:');
      throw error;
    }
  }

  /**
   * Count total files
   */
  async countTotal(where?: Prisma.FileMetadataWhereInput): Promise<number> {
    try {
      return await prisma.fileMetadata.count({ where });
    } catch (error) {
      logger.error({ error }, 'Error counting files:');
      throw error;
    }
  }

  /**
   * Get file statistics
   */
  async getStatistics() {
    try {
      const [total, active, inactive, deleted] = await Promise.all([
        prisma.fileMetadata.count(),
        prisma.fileMetadata.count({ where: { status: FileStatus.ACTIVE } }),
        prisma.fileMetadata.count({ where: { status: FileStatus.INACTIVE } }),
        prisma.fileMetadata.count({ where: { status: FileStatus.DELETED } }),
      ]);

      return { total, active, inactive, deleted };
    } catch (error) {
      logger.error({ error }, 'Error getting file statistics:');
      throw error;
    }
  }
}

/**
 * Singleton repository instance used across the application.
 */
const fileMetadataRepository = new FileMetadataRepository();

export default fileMetadataRepository;
