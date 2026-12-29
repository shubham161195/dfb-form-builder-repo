
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { ProductSku, Prisma } from '@prisma/client';
import { ProductSkuStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toProductSkuStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  PRODUCT_SKU_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { ProductSkuListFilter } from '@repositories/product-sku.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import productSkuRepository from '@repositories/product-sku.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const PRODUCT_SKU_IMPORT_COLUMNS = [

  { key: 'sku_name', sample: 'Sample' },

  { key: 'sku_id', sample: 'Sample' },

  { key: 'category', sample: 'Sample' },

  { key: 'details', sample: 'Sample' },

  { key: 'start_date', sample: 'Sample' },

  { key: 'end_date', sample: 'Sample' },

  { key: 'size_variant', sample: 'Sample' },

  { key: 'recipe_name', sample: 'Sample' },

  { key: 'base_price', sample: '1' },

  { key: 'store_availability', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface ProductSkuQueryOptions {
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

type ProductSkuCreatePayload = {

  sku_name: string;

  sku_id: string;

  category: string;

  details: string;

  start_date: string;

  end_date: string;

  size_variant: string;

  recipe_name: string;

  base_price: number;

  store_availability: string;

  status?: 'active' | 'inactive';
};

type ProductSkuUpdatePayload = Partial<ProductSkuCreatePayload>;

export interface ProductSkuListResult {
  data: ProductSku[];
  pagination: PaginatedResult<ProductSku>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type ProductSkuMutationResult = ApprovalMutationResult<ProductSku>;

export type ProductSkuExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface ProductSkuExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class ProductSkuService {
  private normalizeStatus(status?: string): ProductSkuStatus {
    return status?.toLowerCase() === 'inactive' ? ProductSkuStatus.INACTIVE : ProductSkuStatus.ACTIVE;
  }

  private buildCreatePayload(data: ProductSkuCreatePayload): Record<string, unknown> {
    return {

      skuName: data.sku_name,

      skuId: data.sku_id,

      category: data.category,

      details: data.details,

      startDate: data.start_date,

      endDate: data.end_date,

      sizeVariant: data.size_variant,

      recipeName: data.recipe_name,

      basePrice: data.base_price,

      storeAvailability: data.store_availability,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: ProductSkuUpdatePayload): Record<string, unknown> {
    return {

      skuName: data.sku_name !== undefined
        ? data.sku_name
        : undefined,

      skuId: data.sku_id !== undefined
        ? data.sku_id
        : undefined,

      category: data.category !== undefined
        ? data.category
        : undefined,

      details: data.details !== undefined
        ? data.details
        : undefined,

      startDate: data.start_date !== undefined
        ? data.start_date
        : undefined,

      endDate: data.end_date !== undefined
        ? data.end_date
        : undefined,

      sizeVariant: data.size_variant !== undefined
        ? data.size_variant
        : undefined,

      recipeName: data.recipe_name !== undefined
        ? data.recipe_name
        : undefined,

      basePrice: data.base_price !== undefined
        ? data.base_price
        : undefined,

      storeAvailability: data.store_availability !== undefined
        ? data.store_availability
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private productSkuToSnapshot(record: ProductSku): Record<string, unknown> {
    return {

      skuName: record.skuName,

      skuId: record.skuId,

      category: record.category,

      details: record.details,

      startDate: record.startDate,

      endDate: record.endDate,

      sizeVariant: record.sizeVariant,

      recipeName: record.recipeName,

      basePrice: record.basePrice,

      storeAvailability: record.storeAvailability,

      status: record.status.toLowerCase(),
    };
  }

  private async loadProductSku(entityId: number): Promise<ProductSku> {
    const record = await productSkuRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`ProductSku ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: ProductSkuCreatePayload, actor: ApprovalActor): Promise<ProductSkuMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.PRODUCT_SKU,
          menuRoute: MenuRoute.PRODUCT_SKUS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadProductSku(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ProductSku created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`ProductSku create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating productSku:');
      throw error;
    }
  }

  async findAll(options: ProductSkuQueryOptions = {}): Promise<ProductSkuListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'sku_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await productSkuRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.PRODUCT_SKU,
        MenuRoute.PRODUCT_SKUS,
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
      logger.error({ error }, 'Error fetching productSkus:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return productSkuRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching productSku with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: ProductSkuUpdatePayload,
    actor: ApprovalActor
  ): Promise<ProductSkuMutationResult | null> {
    try {
      const existing = await productSkuRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.PRODUCT_SKU,
          menuRoute: MenuRoute.PRODUCT_SKUS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.productSkuToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadProductSku(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ProductSku updated: id ${id}`);
      } else {
        logger.info(`ProductSku update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating productSku with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<ProductSkuMutationResult | null> {
    try {
      const existing = await productSkuRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('ProductSku is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.PRODUCT_SKU,
          menuRoute: MenuRoute.PRODUCT_SKUS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.productSkuToSnapshot(existing),
        },
        (entityId) => this.loadProductSku(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ProductSku deleted (soft): id ${id}`);
      } else {
        logger.info(`ProductSku delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting productSku with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: ProductSkuQueryOptions = {}): Promise<{
    data: ProductSku[];
    pagination: ProductSkuListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'sku_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await productSkuRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active productSkus:');
      throw error;
    }
  }

  async exportToExcel(options: ProductSkuExportOptions = {}): Promise<ProductSkuExportResult> {
    try {
      const filter: ProductSkuListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await productSkuRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        sku_name: record.skuName,


        sku_id: record.skuId,


        category: record.category,


        details: record.details,


        start_date: record.startDate,


        end_date: record.endDate,


        size_variant: record.sizeVariant,


        recipe_name: record.recipeName,


        base_price: record.basePrice,


        store_availability: record.storeAvailability,


        status: record.status === ProductSkuStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'ProductSkus',
        columns: PRODUCT_SKU_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`ProductSku export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('product-skus-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting productSkus to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<ProductSku | null> {
    try {
      const existing = await productSkuRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toProductSkuStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await productSkuRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`ProductSku status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating productSku status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(PRODUCT_SKU_IMPORT_COLUMNS, format, 'product-skus');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, PRODUCT_SKU_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const sku_name = String(row.sku_name || '').trim();

        if (!sku_name) {
          throw new Error('sku_name is required');
        }


        const sku_id = String(row.sku_id || '').trim();

        if (!sku_id) {
          throw new Error('sku_id is required');
        }


        const category = String(row.category || '').trim();

        if (!category) {
          throw new Error('category is required');
        }


        const details = String(row.details || '').trim();

        if (!details) {
          throw new Error('details is required');
        }


        const start_date = String(row.start_date || '').trim();

        if (!start_date) {
          throw new Error('start_date is required');
        }


        const end_date = String(row.end_date || '').trim();

        if (!end_date) {
          throw new Error('end_date is required');
        }


        const size_variant = String(row.size_variant || '').trim();

        if (!size_variant) {
          throw new Error('size_variant is required');
        }


        const recipe_name = String(row.recipe_name || '').trim();

        if (!recipe_name) {
          throw new Error('recipe_name is required');
        }


        const base_priceRaw = String(row.base_price || '').trim();
        const base_price = base_priceRaw === '' ? null : Number(base_priceRaw);
        if (base_priceRaw !== '' && Number.isNaN(base_price)) {
          throw new Error('base_price must be a number');
        }

        if (base_price === null) {
          throw new Error('base_price is required');
        }


        const store_availability = String(row.store_availability || '').trim();

        if (!store_availability) {
          throw new Error('store_availability is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          sku_name,

          sku_id,

          category,

          details,

          start_date,

          end_date,

          size_variant,

          recipe_name,

          base_price,

          store_availability,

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
      ApprovalEntityType.PRODUCT_SKU,
      'productSku',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.PRODUCT_SKU,
      'productSku',
      actor,
      reason
    );
  }
}

export default new ProductSkuService();
