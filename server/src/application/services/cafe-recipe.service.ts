
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { CafeRecipe, Prisma } from '@prisma/client';
import { CafeRecipeStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toCafeRecipeStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  CAFE_RECIPE_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { CafeRecipeListFilter } from '@repositories/cafe-recipe.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import cafeRecipeRepository from '@repositories/cafe-recipe.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const CAFE_RECIPE_IMPORT_COLUMNS = [

  { key: 'recipe_name', sample: 'Sample' },

  { key: 'recipe_id', sample: 'Sample' },

  { key: 'sku_name', sample: 'Sample' },

  { key: 'details', sample: 'Sample' },

  { key: 'preparation_steps', sample: 'Sample' },

  { key: 'ingredient_name', sample: 'Sample' },

  { key: 'quantity', sample: '1' },

  { key: 'unit', sample: 'Sample' },

  { key: 'compliance_certificate', sample: 'Sample' },

  { key: 'version_no', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface CafeRecipeQueryOptions {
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

type CafeRecipeCreatePayload = {

  recipe_name: string;

  recipe_id: string;

  sku_name: string;

  details: string;

  preparation_steps: string;

  ingredient_name: string;

  quantity: number;

  unit: string;

  compliance_certificate: string;

  version_no: string;

  status?: 'active' | 'inactive';
};

type CafeRecipeUpdatePayload = Partial<CafeRecipeCreatePayload>;

export interface CafeRecipeListResult {
  data: CafeRecipe[];
  pagination: PaginatedResult<CafeRecipe>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type CafeRecipeMutationResult = ApprovalMutationResult<CafeRecipe>;

export type CafeRecipeExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface CafeRecipeExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class CafeRecipeService {
  private normalizeStatus(status?: string): CafeRecipeStatus {
    return status?.toLowerCase() === 'inactive' ? CafeRecipeStatus.INACTIVE : CafeRecipeStatus.ACTIVE;
  }

  private buildCreatePayload(data: CafeRecipeCreatePayload): Record<string, unknown> {
    return {

      recipeName: data.recipe_name,

      recipeId: data.recipe_id,

      skuName: data.sku_name,

      details: data.details,

      preparationSteps: data.preparation_steps,

      ingredientName: data.ingredient_name,

      quantity: data.quantity,

      unit: data.unit,

      complianceCertificate: data.compliance_certificate,

      versionNo: data.version_no,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: CafeRecipeUpdatePayload): Record<string, unknown> {
    return {

      recipeName: data.recipe_name !== undefined
        ? data.recipe_name
        : undefined,

      recipeId: data.recipe_id !== undefined
        ? data.recipe_id
        : undefined,

      skuName: data.sku_name !== undefined
        ? data.sku_name
        : undefined,

      details: data.details !== undefined
        ? data.details
        : undefined,

      preparationSteps: data.preparation_steps !== undefined
        ? data.preparation_steps
        : undefined,

      ingredientName: data.ingredient_name !== undefined
        ? data.ingredient_name
        : undefined,

      quantity: data.quantity !== undefined
        ? data.quantity
        : undefined,

      unit: data.unit !== undefined
        ? data.unit
        : undefined,

      complianceCertificate: data.compliance_certificate !== undefined
        ? data.compliance_certificate
        : undefined,

      versionNo: data.version_no !== undefined
        ? data.version_no
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private cafeRecipeToSnapshot(record: CafeRecipe): Record<string, unknown> {
    return {

      recipeName: record.recipeName,

      recipeId: record.recipeId,

      skuName: record.skuName,

      details: record.details,

      preparationSteps: record.preparationSteps,

      ingredientName: record.ingredientName,

      quantity: record.quantity,

      unit: record.unit,

      complianceCertificate: record.complianceCertificate,

      versionNo: record.versionNo,

      status: record.status.toLowerCase(),
    };
  }

  private async loadCafeRecipe(entityId: number): Promise<CafeRecipe> {
    const record = await cafeRecipeRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`CafeRecipe ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: CafeRecipeCreatePayload, actor: ApprovalActor): Promise<CafeRecipeMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.CAFE_RECIPE,
          menuRoute: MenuRoute.CAFE_RECIPES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadCafeRecipe(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`CafeRecipe created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`CafeRecipe create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating cafeRecipe:');
      throw error;
    }
  }

  async findAll(options: CafeRecipeQueryOptions = {}): Promise<CafeRecipeListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'recipe_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await cafeRecipeRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.CAFE_RECIPE,
        MenuRoute.CAFE_RECIPES,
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
      logger.error({ error }, 'Error fetching cafeRecipes:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return cafeRecipeRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching cafeRecipe with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: CafeRecipeUpdatePayload,
    actor: ApprovalActor
  ): Promise<CafeRecipeMutationResult | null> {
    try {
      const existing = await cafeRecipeRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.CAFE_RECIPE,
          menuRoute: MenuRoute.CAFE_RECIPES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.cafeRecipeToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadCafeRecipe(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`CafeRecipe updated: id ${id}`);
      } else {
        logger.info(`CafeRecipe update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating cafeRecipe with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<CafeRecipeMutationResult | null> {
    try {
      const existing = await cafeRecipeRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('CafeRecipe is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.CAFE_RECIPE,
          menuRoute: MenuRoute.CAFE_RECIPES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.cafeRecipeToSnapshot(existing),
        },
        (entityId) => this.loadCafeRecipe(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`CafeRecipe deleted (soft): id ${id}`);
      } else {
        logger.info(`CafeRecipe delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting cafeRecipe with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: CafeRecipeQueryOptions = {}): Promise<{
    data: CafeRecipe[];
    pagination: CafeRecipeListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'recipe_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await cafeRecipeRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active cafeRecipes:');
      throw error;
    }
  }

  async exportToExcel(options: CafeRecipeExportOptions = {}): Promise<CafeRecipeExportResult> {
    try {
      const filter: CafeRecipeListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await cafeRecipeRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        recipe_name: record.recipeName,


        recipe_id: record.recipeId,


        sku_name: record.skuName,


        details: record.details,


        preparation_steps: record.preparationSteps,


        ingredient_name: record.ingredientName,


        quantity: record.quantity,


        unit: record.unit,


        compliance_certificate: record.complianceCertificate,


        version_no: record.versionNo,


        status: record.status === CafeRecipeStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'CafeRecipes',
        columns: CAFE_RECIPE_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`CafeRecipe export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('cafe-recipes-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting cafeRecipes to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<CafeRecipe | null> {
    try {
      const existing = await cafeRecipeRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toCafeRecipeStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await cafeRecipeRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`CafeRecipe status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating cafeRecipe status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(CAFE_RECIPE_IMPORT_COLUMNS, format, 'cafe-recipes');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, CAFE_RECIPE_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const recipe_name = String(row.recipe_name || '').trim();

        if (!recipe_name) {
          throw new Error('recipe_name is required');
        }


        const recipe_id = String(row.recipe_id || '').trim();

        if (!recipe_id) {
          throw new Error('recipe_id is required');
        }


        const sku_name = String(row.sku_name || '').trim();

        if (!sku_name) {
          throw new Error('sku_name is required');
        }


        const details = String(row.details || '').trim();

        if (!details) {
          throw new Error('details is required');
        }


        const preparation_steps = String(row.preparation_steps || '').trim();

        if (!preparation_steps) {
          throw new Error('preparation_steps is required');
        }


        const ingredient_name = String(row.ingredient_name || '').trim();

        if (!ingredient_name) {
          throw new Error('ingredient_name is required');
        }


        const quantityRaw = String(row.quantity || '').trim();
        const quantity = quantityRaw === '' ? null : Number(quantityRaw);
        if (quantityRaw !== '' && Number.isNaN(quantity)) {
          throw new Error('quantity must be a number');
        }

        if (quantity === null) {
          throw new Error('quantity is required');
        }


        const unit = String(row.unit || '').trim();

        if (!unit) {
          throw new Error('unit is required');
        }


        const compliance_certificate = String(row.compliance_certificate || '').trim();

        if (!compliance_certificate) {
          throw new Error('compliance_certificate is required');
        }


        const version_no = String(row.version_no || '').trim();

        if (!version_no) {
          throw new Error('version_no is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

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
      ApprovalEntityType.CAFE_RECIPE,
      'cafeRecipe',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.CAFE_RECIPE,
      'cafeRecipe',
      actor,
      reason
    );
  }
}

export default new CafeRecipeService();
