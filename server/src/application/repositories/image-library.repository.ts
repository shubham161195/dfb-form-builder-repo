
/**
 * ImageLibrary Repository
 * Data access layer for image-library operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { ImageLibrary, Prisma } from '@prisma/client';
import { ImageLibraryStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/image-library-search.json';
const FALLBACK_SEARCH_FIELDS = ['image'] as const;
const SEARCH_FIELD_ALLOWLIST = ['image'] as const;

export type ImageLibraryListFilter = {
  search?: string;
  status?: ImageLibraryStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.ImageLibraryOrderByWithRelationInput> = {
  id: 'id',

  image: 'image',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.ImageLibraryOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { image: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): ImageLibraryStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in ImageLibraryStatus ? (normalized as ImageLibraryStatus) : undefined;
}

/** Repository for image-library CRUD queries */
export class ImageLibraryRepository extends BaseRepository<ImageLibrary> {
  /** Initialize repository against the imageLibrary Prisma model */
  constructor() {
    super('imageLibrary');
  }

  private async buildListWhere(filter?: ImageLibraryListFilter): Promise<Prisma.ImageLibraryWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.ImageLibraryWhereInput>({})
      : withApprovedOnly<Prisma.ImageLibraryWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.ImageLibraryWhereInput>({
        configKey: SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_SEARCH_FIELDS,
        allowlist: SEARCH_FIELD_ALLOWLIST,
        search: filter.search,
      });
    }

    if (filter?.status !== undefined) {
      const normalized =
        typeof filter.status === 'string'
          ? normalizeStatus(filter.status)
          : filter.status;
      if (normalized) {
        where.status = normalized;
      }
    }


    return where;
  }

  async findById(id: number | string): Promise<ImageLibrary | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.imageLibrary.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: ImageLibraryStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding image-library by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<ImageLibrary | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.imageLibrary.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding image-library by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<ImageLibrary | null> {
    try {
      return await prisma.imageLibrary.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding image-library by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: ImageLibraryListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.imageLibrary.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.imageLibrary.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding image-library records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: ImageLibraryListFilter): Promise<ImageLibrary[]> {
    try {
      return await prisma.imageLibrary.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding image-library records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<ImageLibraryListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: ImageLibraryStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create image-library
   */
  async create(data: Prisma.ImageLibraryCreateInput): Promise<ImageLibrary> {
    try {
      return await prisma.imageLibrary.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating image-library:');
      throw error;
    }
  }

  /**
   * Update image-library
   */
  async update(id: number, data: Prisma.ImageLibraryUpdateInput): Promise<ImageLibrary> {
    try {
      return await prisma.imageLibrary.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating image-library:');
      throw error;
    }
  }

  /**
   * Soft delete image-library by setting deleted_at
   */
  async softDeleteImageLibrary(id: number): Promise<ImageLibrary> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const imageLibraryRepository = new ImageLibraryRepository();

export default imageLibraryRepository;
