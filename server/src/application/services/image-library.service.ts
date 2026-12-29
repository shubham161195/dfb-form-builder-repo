import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { ImageLibrary, Prisma } from '@prisma/client';
import { ImageLibraryStatus } from '@application/databases/prisma/sqlite-enums';
import { ApprovalEntityType, MenuRoute } from '@application/constants';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import {
  approveEntityApprovalRequest,
  rejectEntityApprovalRequest,
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
  submitEntityDeleteApproval,
} from '@application/helpers/approval.helper';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toImageLibraryStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  IMAGE_LIBRARY_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { ImageLibraryListFilter } from '@repositories/image-library.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import imageLibraryRepository from '@repositories/image-library.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const IMAGE_LIBRARY_IMPORT_COLUMNS = [

  { key: 'image', sample: 'https://example.com/image.png' },

  { key: 'status', sample: 'active' },
];

interface ImageLibraryQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type ImageLibraryCreatePayload = {

  image?: string | null;

  status?: 'active' | 'inactive';
};

type ImageLibraryUpdatePayload = Partial<ImageLibraryCreatePayload>;

export interface ImageLibraryListResult {
  data: ImageLibrary[];
  pagination: PaginatedResult<ImageLibrary>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type ImageLibraryMutationResult = ApprovalMutationResult<ImageLibrary>;

export type ImageLibraryExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface ImageLibraryExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class ImageLibraryService {
  private normalizeStatus(status?: string): ImageLibraryStatus {
    return status?.toLowerCase() === 'inactive' ? ImageLibraryStatus.INACTIVE : ImageLibraryStatus.ACTIVE;
  }

  private buildCreatePayload(data: ImageLibraryCreatePayload): Record<string, unknown> {
    return {

      image: data.image ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: ImageLibraryUpdatePayload): Record<string, unknown> {
    return {

      image: data.image !== undefined
        ? data.image
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private imageLibraryToSnapshot(record: ImageLibrary): Record<string, unknown> {
    return {

      image: record.image,

      status: record.status.toLowerCase(),
    };
  }

  private async loadImageLibrary(entityId: number): Promise<ImageLibrary> {
    const record = await imageLibraryRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`ImageLibrary ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: ImageLibraryCreatePayload, actor: ApprovalActor): Promise<ImageLibraryMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.IMAGE_LIBRARY,
          menuRoute: MenuRoute.IMAGE_LIBRARIES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadImageLibrary(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ImageLibrary created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`ImageLibrary create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating image-library:');
      throw error;
    }
  }

  async findAll(options: ImageLibraryQueryOptions = {}): Promise<ImageLibraryListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'image',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await imageLibraryRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.IMAGE_LIBRARY,
        MenuRoute.IMAGE_LIBRARIES,
        entityIds,
        includeApproval
      );

      const pagination = buildPaginationMeta(page, limit, total);

      return {
        data,
        pendingByEntityId,
        pendingCreates,
        pagination,
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching image-libraries:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return imageLibraryRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching image-library with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: ImageLibraryUpdatePayload,
    actor: ApprovalActor
  ): Promise<ImageLibraryMutationResult | null> {
    try {
      const existing = await imageLibraryRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.IMAGE_LIBRARY,
          menuRoute: MenuRoute.IMAGE_LIBRARIES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.imageLibraryToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadImageLibrary(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ImageLibrary updated: id ${id}`);
      } else {
        logger.info(`ImageLibrary update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating image-library with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<ImageLibraryMutationResult | null> {
    try {
      const existing = await imageLibraryRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('ImageLibrary is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.IMAGE_LIBRARY,
          menuRoute: MenuRoute.IMAGE_LIBRARIES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.imageLibraryToSnapshot(existing),
        },
        (entityId) => this.loadImageLibrary(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ImageLibrary deleted (soft): id ${id}`);
      } else {
        logger.info(`ImageLibrary delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting image-library with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: ImageLibraryQueryOptions = {}): Promise<{
    data: ImageLibraryListResult['data'];
    pagination: ImageLibraryListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'image',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await imageLibraryRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active image-libraries:');
      throw error;
    }
  }

  async exportToExcel(options: ImageLibraryExportOptions = {}): Promise<ImageLibraryExportResult> {
    try {
      const filter: ImageLibraryListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await imageLibraryRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        image: record.image,


        status: record.status === ImageLibraryStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Image-libraries',
        columns: IMAGE_LIBRARY_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`ImageLibrary export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('image-libraries-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting image-libraries to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<ImageLibrary | null> {
    try {
      const existing = await imageLibraryRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toImageLibraryStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await imageLibraryRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`ImageLibrary status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating image-library status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(IMAGE_LIBRARY_IMPORT_COLUMNS, format, 'image-libraries');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, IMAGE_LIBRARY_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const image = String(row.image || '').trim();

        if (!image) {
          throw new Error('image is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          image,

          status,
        };


        const mutation = await this.create(payload, actor);
        if (mutation.kind === 'pending') {
          result.pending += 1;
        } else {
          result.created += 1;
        }

      } catch (error) {
        result.failed += 1;
        result.errors.push({
          row: rowNum,
          message: getErrorMessage(error) || 'Import row failed',
        });
      }
    }

    return result;
  }

  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const request = await approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.IMAGE_LIBRARY,
      'image-library',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.IMAGE_LIBRARY,
      'image-library',
      actor,
      reason
    );
  }
}

export default new ImageLibraryService();
