
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { SalesInsight, Prisma } from '@prisma/client';
import { SalesInsightStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toSalesInsightStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  SALES_INSIGHT_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { SalesInsightListFilter } from '@repositories/sales-insight.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import salesInsightRepository from '@repositories/sales-insight.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const SALES_INSIGHT_IMPORT_COLUMNS = [

  { key: 'report_name', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'product_name', sample: 'Sample' },

  { key: 'period', sample: 'Sample' },

  { key: 'sales_amount', sample: '1' },

  { key: 'mailer_note', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface SalesInsightQueryOptions {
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

type SalesInsightCreatePayload = {

  report_name: string;

  store_name: string;

  product_name: string;

  period: string;

  sales_amount: number;

  mailer_note: string;

  status?: 'active' | 'inactive';
};

type SalesInsightUpdatePayload = Partial<SalesInsightCreatePayload>;

export interface SalesInsightListResult {
  data: SalesInsight[];
  pagination: PaginatedResult<SalesInsight>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type SalesInsightMutationResult = ApprovalMutationResult<SalesInsight>;

export type SalesInsightExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface SalesInsightExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class SalesInsightService {
  private normalizeStatus(status?: string): SalesInsightStatus {
    return status?.toLowerCase() === 'inactive' ? SalesInsightStatus.INACTIVE : SalesInsightStatus.ACTIVE;
  }

  private buildCreatePayload(data: SalesInsightCreatePayload): Record<string, unknown> {
    return {

      reportName: data.report_name,

      storeName: data.store_name,

      productName: data.product_name,

      period: data.period,

      salesAmount: data.sales_amount,

      mailerNote: data.mailer_note,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: SalesInsightUpdatePayload): Record<string, unknown> {
    return {

      reportName: data.report_name !== undefined
        ? data.report_name
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      productName: data.product_name !== undefined
        ? data.product_name
        : undefined,

      period: data.period !== undefined
        ? data.period
        : undefined,

      salesAmount: data.sales_amount !== undefined
        ? data.sales_amount
        : undefined,

      mailerNote: data.mailer_note !== undefined
        ? data.mailer_note
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private salesInsightToSnapshot(record: SalesInsight): Record<string, unknown> {
    return {

      reportName: record.reportName,

      storeName: record.storeName,

      productName: record.productName,

      period: record.period,

      salesAmount: record.salesAmount,

      mailerNote: record.mailerNote,

      status: record.status.toLowerCase(),
    };
  }

  private async loadSalesInsight(entityId: number): Promise<SalesInsight> {
    const record = await salesInsightRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`SalesInsight ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: SalesInsightCreatePayload, actor: ApprovalActor): Promise<SalesInsightMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.SALES_INSIGHT,
          menuRoute: MenuRoute.SALES_INSIGHTS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadSalesInsight(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`SalesInsight created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`SalesInsight create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating salesInsight:');
      throw error;
    }
  }

  async findAll(options: SalesInsightQueryOptions = {}): Promise<SalesInsightListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'report_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await salesInsightRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.SALES_INSIGHT,
        MenuRoute.SALES_INSIGHTS,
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
      logger.error({ error }, 'Error fetching salesInsights:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return salesInsightRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching salesInsight with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: SalesInsightUpdatePayload,
    actor: ApprovalActor
  ): Promise<SalesInsightMutationResult | null> {
    try {
      const existing = await salesInsightRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.SALES_INSIGHT,
          menuRoute: MenuRoute.SALES_INSIGHTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.salesInsightToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadSalesInsight(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`SalesInsight updated: id ${id}`);
      } else {
        logger.info(`SalesInsight update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating salesInsight with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<SalesInsightMutationResult | null> {
    try {
      const existing = await salesInsightRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('SalesInsight is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.SALES_INSIGHT,
          menuRoute: MenuRoute.SALES_INSIGHTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.salesInsightToSnapshot(existing),
        },
        (entityId) => this.loadSalesInsight(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`SalesInsight deleted (soft): id ${id}`);
      } else {
        logger.info(`SalesInsight delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting salesInsight with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: SalesInsightQueryOptions = {}): Promise<{
    data: SalesInsight[];
    pagination: SalesInsightListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'report_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await salesInsightRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active salesInsights:');
      throw error;
    }
  }

  async exportToExcel(options: SalesInsightExportOptions = {}): Promise<SalesInsightExportResult> {
    try {
      const filter: SalesInsightListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await salesInsightRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        report_name: record.reportName,


        store_name: record.storeName,


        product_name: record.productName,


        period: record.period,


        sales_amount: record.salesAmount,


        mailer_note: record.mailerNote,


        status: record.status === SalesInsightStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'SalesInsights',
        columns: SALES_INSIGHT_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`SalesInsight export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('sales-insights-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting salesInsights to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<SalesInsight | null> {
    try {
      const existing = await salesInsightRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toSalesInsightStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await salesInsightRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`SalesInsight status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating salesInsight status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(SALES_INSIGHT_IMPORT_COLUMNS, format, 'sales-insights');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, SALES_INSIGHT_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const report_name = String(row.report_name || '').trim();

        if (!report_name) {
          throw new Error('report_name is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const product_name = String(row.product_name || '').trim();

        if (!product_name) {
          throw new Error('product_name is required');
        }


        const period = String(row.period || '').trim();

        if (!period) {
          throw new Error('period is required');
        }


        const sales_amountRaw = String(row.sales_amount || '').trim();
        const sales_amount = sales_amountRaw === '' ? null : Number(sales_amountRaw);
        if (sales_amountRaw !== '' && Number.isNaN(sales_amount)) {
          throw new Error('sales_amount must be a number');
        }

        if (sales_amount === null) {
          throw new Error('sales_amount is required');
        }


        const mailer_note = String(row.mailer_note || '').trim();

        if (!mailer_note) {
          throw new Error('mailer_note is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          report_name,

          store_name,

          product_name,

          period,

          sales_amount,

          mailer_note,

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
      ApprovalEntityType.SALES_INSIGHT,
      'salesInsight',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.SALES_INSIGHT,
      'salesInsight',
      actor,
      reason
    );
  }
}

export default new SalesInsightService();
