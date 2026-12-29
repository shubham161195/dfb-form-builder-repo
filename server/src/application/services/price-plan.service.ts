
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { PricePlan, Prisma } from '@prisma/client';
import { PricePlanStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toPricePlanStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  PRICE_PLAN_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { PricePlanListFilter } from '@repositories/price-plan.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import pricePlanRepository from '@repositories/price-plan.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const PRICE_PLAN_IMPORT_COLUMNS = [

  { key: 'sku_name', sample: 'Sample' },

  { key: 'cluster_name', sample: 'Sample' },

  { key: 'base_price', sample: '1' },

  { key: 'channel', sample: 'Sample' },

  { key: 'region', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'promo_price', sample: '1' },

  { key: 'start_date', sample: 'Sample' },

  { key: 'end_date', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface PricePlanQueryOptions {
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

type PricePlanCreatePayload = {

  sku_name: string;

  cluster_name: string;

  base_price: number;

  channel: string;

  region: string;

  store_name: string;

  promo_price: number;

  start_date: string;

  end_date: string;

  status?: 'active' | 'inactive';
};

type PricePlanUpdatePayload = Partial<PricePlanCreatePayload>;

export interface PricePlanListResult {
  data: PricePlan[];
  pagination: PaginatedResult<PricePlan>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type PricePlanMutationResult = ApprovalMutationResult<PricePlan>;

export type PricePlanExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface PricePlanExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class PricePlanService {
  private normalizeStatus(status?: string): PricePlanStatus {
    return status?.toLowerCase() === 'inactive' ? PricePlanStatus.INACTIVE : PricePlanStatus.ACTIVE;
  }

  private buildCreatePayload(data: PricePlanCreatePayload): Record<string, unknown> {
    return {

      skuName: data.sku_name,

      clusterName: data.cluster_name,

      basePrice: data.base_price,

      channel: data.channel,

      region: data.region,

      storeName: data.store_name,

      promoPrice: data.promo_price,

      startDate: data.start_date,

      endDate: data.end_date,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: PricePlanUpdatePayload): Record<string, unknown> {
    return {

      skuName: data.sku_name !== undefined
        ? data.sku_name
        : undefined,

      clusterName: data.cluster_name !== undefined
        ? data.cluster_name
        : undefined,

      basePrice: data.base_price !== undefined
        ? data.base_price
        : undefined,

      channel: data.channel !== undefined
        ? data.channel
        : undefined,

      region: data.region !== undefined
        ? data.region
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      promoPrice: data.promo_price !== undefined
        ? data.promo_price
        : undefined,

      startDate: data.start_date !== undefined
        ? data.start_date
        : undefined,

      endDate: data.end_date !== undefined
        ? data.end_date
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private pricePlanToSnapshot(record: PricePlan): Record<string, unknown> {
    return {

      skuName: record.skuName,

      clusterName: record.clusterName,

      basePrice: record.basePrice,

      channel: record.channel,

      region: record.region,

      storeName: record.storeName,

      promoPrice: record.promoPrice,

      startDate: record.startDate,

      endDate: record.endDate,

      status: record.status.toLowerCase(),
    };
  }

  private async loadPricePlan(entityId: number): Promise<PricePlan> {
    const record = await pricePlanRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`PricePlan ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: PricePlanCreatePayload, actor: ApprovalActor): Promise<PricePlanMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.PRICE_PLAN,
          menuRoute: MenuRoute.PRICE_PLANS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadPricePlan(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`PricePlan created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`PricePlan create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating pricePlan:');
      throw error;
    }
  }

  async findAll(options: PricePlanQueryOptions = {}): Promise<PricePlanListResult> {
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

      const { data, total } = await pricePlanRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.PRICE_PLAN,
        MenuRoute.PRICE_PLANS,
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
      logger.error({ error }, 'Error fetching pricePlans:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return pricePlanRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching pricePlan with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: PricePlanUpdatePayload,
    actor: ApprovalActor
  ): Promise<PricePlanMutationResult | null> {
    try {
      const existing = await pricePlanRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.PRICE_PLAN,
          menuRoute: MenuRoute.PRICE_PLANS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.pricePlanToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadPricePlan(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`PricePlan updated: id ${id}`);
      } else {
        logger.info(`PricePlan update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating pricePlan with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<PricePlanMutationResult | null> {
    try {
      const existing = await pricePlanRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('PricePlan is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.PRICE_PLAN,
          menuRoute: MenuRoute.PRICE_PLANS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.pricePlanToSnapshot(existing),
        },
        (entityId) => this.loadPricePlan(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`PricePlan deleted (soft): id ${id}`);
      } else {
        logger.info(`PricePlan delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting pricePlan with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: PricePlanQueryOptions = {}): Promise<{
    data: PricePlan[];
    pagination: PricePlanListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'sku_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await pricePlanRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active pricePlans:');
      throw error;
    }
  }

  async exportToExcel(options: PricePlanExportOptions = {}): Promise<PricePlanExportResult> {
    try {
      const filter: PricePlanListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await pricePlanRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        sku_name: record.skuName,


        cluster_name: record.clusterName,


        base_price: record.basePrice,


        channel: record.channel,


        region: record.region,


        store_name: record.storeName,


        promo_price: record.promoPrice,


        start_date: record.startDate,


        end_date: record.endDate,


        status: record.status === PricePlanStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'PricePlans',
        columns: PRICE_PLAN_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`PricePlan export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('price-plans-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting pricePlans to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<PricePlan | null> {
    try {
      const existing = await pricePlanRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toPricePlanStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await pricePlanRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`PricePlan status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating pricePlan status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(PRICE_PLAN_IMPORT_COLUMNS, format, 'price-plans');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, PRICE_PLAN_IMPORT_COLUMNS.map(({ key }) => key));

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


        const cluster_name = String(row.cluster_name || '').trim();

        if (!cluster_name) {
          throw new Error('cluster_name is required');
        }


        const base_priceRaw = String(row.base_price || '').trim();
        const base_price = base_priceRaw === '' ? null : Number(base_priceRaw);
        if (base_priceRaw !== '' && Number.isNaN(base_price)) {
          throw new Error('base_price must be a number');
        }

        if (base_price === null) {
          throw new Error('base_price is required');
        }


        const channel = String(row.channel || '').trim();

        if (!channel) {
          throw new Error('channel is required');
        }


        const region = String(row.region || '').trim();

        if (!region) {
          throw new Error('region is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const promo_priceRaw = String(row.promo_price || '').trim();
        const promo_price = promo_priceRaw === '' ? null : Number(promo_priceRaw);
        if (promo_priceRaw !== '' && Number.isNaN(promo_price)) {
          throw new Error('promo_price must be a number');
        }

        if (promo_price === null) {
          throw new Error('promo_price is required');
        }


        const start_date = String(row.start_date || '').trim();

        if (!start_date) {
          throw new Error('start_date is required');
        }


        const end_date = String(row.end_date || '').trim();

        if (!end_date) {
          throw new Error('end_date is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          sku_name,

          cluster_name,

          base_price,

          channel,

          region,

          store_name,

          promo_price,

          start_date,

          end_date,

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
      ApprovalEntityType.PRICE_PLAN,
      'pricePlan',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.PRICE_PLAN,
      'pricePlan',
      actor,
      reason
    );
  }
}

export default new PricePlanService();
