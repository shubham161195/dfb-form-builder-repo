import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { SkuMaster, Prisma } from '@prisma/client';
import { SkuStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toSkuStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  SKU_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { SkuListFilter } from '@repositories/sku.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import skuRepository from '@repositories/sku.repository';
import recipeRepository from '@repositories/recipe.repository';
import imageLibraryRepository from '@repositories/image-library.repository';
import { BadRequestException } from '@application/errors';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const SKU_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'version', sample: 'v1' },

  { key: 'recipe_name', sample: 'Base recipe' },

  { key: 'recipe_preparation', sample: 'Mix ingredients and bake' },

  { key: 'default_recipe_id', sample: '1' },

  { key: 'description', sample: 'Sample description' },

  { key: 'image_id1', sample: '1' },

  { key: 'image_id2', sample: '2' },

  { key: 'image_id3', sample: '3' },

  { key: 'sku_type', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'status', sample: 'active' },
];

interface SkuMasterQueryOptions {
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

type SkuMasterCreatePayload = {

  name: string;

  default_recipe_id?: number | null;

  description?: string | null;

  image_id1?: number | null;

  image_id2?: number | null;

  image_id3?: number | null;

  sku_type?: Prisma.JsonValue | null;

  status?: 'active' | 'inactive';

  version: string;

  recipe_name: string;

  recipe_preparation: string;
};

type SkuMasterUpdatePayload = Partial<SkuMasterCreatePayload> & {
  recipe_id?: number;
  recipe_status?: 'active' | 'inactive';
};

export interface SkuListResult {
  data: SkuMaster[];
  pagination: PaginatedResult<SkuMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type SkuMutationResult = ApprovalMutationResult<SkuMaster>;

export type SkuExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface SkuExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class SkuMasterService {
  private async assertImageIdsExist(data: {
    image_id1?: number | null;
    image_id2?: number | null;
    image_id3?: number | null;
  }): Promise<void> {
    const checks: Array<{ field: string; id: number | null | undefined }> = [
      { field: 'image_id1', id: data.image_id1 },
      { field: 'image_id2', id: data.image_id2 },
      { field: 'image_id3', id: data.image_id3 },
    ];

    for (const { field, id } of checks) {
      if (id === undefined || id === null) {
        continue;
      }
      const image = await imageLibraryRepository.findById(id);
      if (!image) {
        throw new Error(`ImageLibrary with id ${id} not found for ${field}`);
      }
    }
  }
  private normalizeStatus(status?: string): SkuStatus {
    return status?.toLowerCase() === 'inactive' ? SkuStatus.INACTIVE : SkuStatus.ACTIVE;
  }

  private buildCreatePayload(data: SkuMasterCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      defaultRecipeId: data.default_recipe_id ?? null,

      description: data.description ?? null,

      imageId1: data.image_id1 ?? null,

      imageId2: data.image_id2 ?? null,

      imageId3: data.image_id3 ?? null,

      skuType: data.sku_type ?? null,

      status: this.normalizeStatus(data.status),

      version: data.version,

      recipe_name: data.recipe_name,

      recipe_preparation: data.recipe_preparation,
    };
  }

  private buildUpdatePayload(data: SkuMasterUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      defaultRecipeId: data.default_recipe_id !== undefined
        ? data.default_recipe_id
        : undefined,

      description: data.description !== undefined
        ? data.description
        : undefined,

      imageId1: data.image_id1 !== undefined
        ? data.image_id1
        : undefined,

      imageId2: data.image_id2 !== undefined
        ? data.image_id2
        : undefined,

      imageId3: data.image_id3 !== undefined
        ? data.image_id3
        : undefined,

      skuType: data.sku_type !== undefined
        ? data.sku_type
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,

      ...(data.recipe_id !== undefined ? { recipe_id: data.recipe_id } : {}),

      ...(data.version !== undefined ? { version: data.version } : {}),

      ...(data.recipe_name !== undefined ? { recipe_name: data.recipe_name } : {}),

      ...(data.recipe_preparation !== undefined
        ? { recipe_preparation: data.recipe_preparation }
        : {}),

      ...(data.recipe_status !== undefined ? { recipe_status: data.recipe_status } : {}),
    };
  }

  private skuToSnapshot(record: SkuMaster): Record<string, unknown> {
    return {

      name: record.name,

      defaultRecipeId: record.defaultRecipeId,

      description: record.description,

      imageId1: record.imageId1,

      imageId2: record.imageId2,

      imageId3: record.imageId3,

      skuType: record.skuType,

      status: record.status.toLowerCase(),
    };
  }

  private async loadSku(entityId: number): Promise<SkuMaster> {
    const record = await skuRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`Sku ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: SkuMasterCreatePayload, actor: ApprovalActor): Promise<SkuMutationResult> {
    try {
      await this.assertImageIdsExist(data);

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.SKU,
          menuRoute: MenuRoute.SKUS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadSku(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`Sku created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`Sku create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating sku:');
      throw error;
    }
  }

  async findAll(options: SkuMasterQueryOptions = {}): Promise<SkuListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await skuRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.SKU,
        MenuRoute.SKUS,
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
      logger.error({ error }, 'Error fetching skus:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return skuRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching sku with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: SkuMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<SkuMutationResult | null> {
    try {
      const existing = await skuRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      if (data.recipe_id !== undefined) {
        const recipe = await recipeRepository.findByIdIncludingInactive(data.recipe_id);
        if (!recipe || recipe.skuId !== id || recipe.deletedAt) {
          throw new BadRequestException('Recipe not found for this SKU');
        }
      }

      await this.assertImageIdsExist(data);

      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.SKU,
          menuRoute: MenuRoute.SKUS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.skuToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadSku(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`Sku updated: id ${id}`);
      } else {
        logger.info(`Sku update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating sku with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<SkuMutationResult | null> {
    try {
      const existing = await skuRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('Sku is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.SKU,
          menuRoute: MenuRoute.SKUS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.skuToSnapshot(existing),
        },
        (entityId) => this.loadSku(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`Sku deleted (soft): id ${id}`);
      } else {
        logger.info(`Sku delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting sku with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: SkuMasterQueryOptions = {}): Promise<{
    data: SkuListResult['data'];
    pagination: SkuListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await skuRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active skus:');
      throw error;
    }
  }

  async exportToExcel(options: SkuExportOptions = {}): Promise<SkuExportResult> {
    try {
      const filter: SkuListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await skuRepository.findForExport(filter);

      const rows = records.map((record) => {
        const primaryRecipe = ((record as any).recipes as
          | Array<{
              version?: string;
              recipeName?: string;
              recipePreparation?: string | null;
            }>
          | undefined)?.[0];

        return {
        id: record.id,

        name: record.name,

        version: primaryRecipe?.version ?? '',

        recipe_name: primaryRecipe?.recipeName ?? '',

        recipe_preparation: primaryRecipe?.recipePreparation ?? '',

        default_recipe_id: record.defaultRecipeId ?? "",


        description: record.description ?? "",


        image_id1: record.imageId1,


        image_id2: record.imageId2,


        image_id3: record.imageId3,


        sku_type: record.skuType,


        status: record.status === SkuStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      };
      });

      const payload: ExcelExportPayload = {
        sheetName: 'Skus',
        columns: SKU_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`Sku export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('skus-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting skus to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<SkuMaster | null> {
    try {
      const existing = await skuRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toSkuStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await skuRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`Sku status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating sku status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return skuRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking sku name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(SKU_IMPORT_COLUMNS, format, 'skus');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, SKU_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const name = String(row.name || '').trim();

        if (!name) {
          throw new Error('name is required');
        }

        const version = String(row.version || '').trim();

        const recipe_name = String(row.recipe_name || '').trim();

        const recipe_preparation = String(row.recipe_preparation || '').trim();

        const parseOptionalId = (raw: unknown, field: string): number | null => {
          const value = String(raw ?? '').trim();
          if (!value) {
            return null;
          }
          const parsed = Number(value);
          if (Number.isNaN(parsed)) {
            throw new Error(`${field} must be a number`);
          }
          return parsed;
        };

        const default_recipe_id = parseOptionalId(row.default_recipe_id, 'default_recipe_id');

        const description = String(row.description || '').trim() || null;

        const image_id1 = parseOptionalId(row.image_id1, 'image_id1');
        const image_id2 = parseOptionalId(row.image_id2, 'image_id2');
        const image_id3 = parseOptionalId(row.image_id3, 'image_id3');

        const skuTypeRaw = String(row.sku_type || '').trim();
        let sku_type: Prisma.JsonValue | null = null;
        if (skuTypeRaw) {
          try {
            sku_type = JSON.parse(skuTypeRaw) as Prisma.JsonValue;
          } catch {
            sku_type = skuTypeRaw;
          }
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;


        const upsertKey = String(name).trim().toLowerCase();
        if (seen.has(upsertKey)) {
          throw new Error(`Duplicate name in file: ${name}`);
        }
        seen.add(upsertKey);

        const existing = await skuRepository.findByNameForImport(name);
        if (!existing) {
          if (!version) {
            throw new Error('version is required');
          }
          if (!recipe_name) {
            throw new Error('recipe_name is required');
          }
          if (!recipe_preparation) {
            throw new Error('recipe_preparation is required');
          }
        }

        const payload = {

          name,

          default_recipe_id,

          description,

          image_id1,

          image_id2,

          image_id3,

          sku_type,

          status,
        };


        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(
            {
              ...payload,
              version,
              recipe_name,
              recipe_preparation,
            },
            actor
          );
        if (!mutation) {
          throw new Error(`Sku not found for update: ${name}`);
        }
        if (mutation.kind === 'pending') {
          result.pending += 1;
        } else if (existing) {
          result.updated += 1;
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
      ApprovalEntityType.SKU,
      'sku',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.SKU,
      'sku',
      actor,
      reason
    );
  }
}

export default new SkuMasterService();
