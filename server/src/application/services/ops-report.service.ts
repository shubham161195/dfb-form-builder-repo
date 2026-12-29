
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { OpsReport, Prisma } from '@prisma/client';
import { OpsReportStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toOpsReportStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  OPS_REPORT_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { OpsReportListFilter } from '@repositories/ops-report.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import opsReportRepository from '@repositories/ops-report.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const OPS_REPORT_IMPORT_COLUMNS = [

  { key: 'report_name', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'period', sample: 'Sample' },

  { key: 'prepared_by', sample: 'Sample' },

  { key: 'summary', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface OpsReportQueryOptions {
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

type OpsReportCreatePayload = {

  report_name: string;

  store_name: string;

  period: string;

  prepared_by: string;

  summary: string;

  status?: 'active' | 'inactive';
};

type OpsReportUpdatePayload = Partial<OpsReportCreatePayload>;

export interface OpsReportListResult {
  data: OpsReport[];
  pagination: PaginatedResult<OpsReport>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type OpsReportMutationResult = ApprovalMutationResult<OpsReport>;

export type OpsReportExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface OpsReportExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class OpsReportService {
  private normalizeStatus(status?: string): OpsReportStatus {
    return status?.toLowerCase() === 'inactive' ? OpsReportStatus.INACTIVE : OpsReportStatus.ACTIVE;
  }

  private buildCreatePayload(data: OpsReportCreatePayload): Record<string, unknown> {
    return {

      reportName: data.report_name,

      storeName: data.store_name,

      period: data.period,

      preparedBy: data.prepared_by,

      summary: data.summary,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: OpsReportUpdatePayload): Record<string, unknown> {
    return {

      reportName: data.report_name !== undefined
        ? data.report_name
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      period: data.period !== undefined
        ? data.period
        : undefined,

      preparedBy: data.prepared_by !== undefined
        ? data.prepared_by
        : undefined,

      summary: data.summary !== undefined
        ? data.summary
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private opsReportToSnapshot(record: OpsReport): Record<string, unknown> {
    return {

      reportName: record.reportName,

      storeName: record.storeName,

      period: record.period,

      preparedBy: record.preparedBy,

      summary: record.summary,

      status: record.status.toLowerCase(),
    };
  }

  private async loadOpsReport(entityId: number): Promise<OpsReport> {
    const record = await opsReportRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`OpsReport ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: OpsReportCreatePayload, actor: ApprovalActor): Promise<OpsReportMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.OPS_REPORT,
          menuRoute: MenuRoute.OPS_REPORTS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadOpsReport(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`OpsReport created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`OpsReport create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating opsReport:');
      throw error;
    }
  }

  async findAll(options: OpsReportQueryOptions = {}): Promise<OpsReportListResult> {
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

      const { data, total } = await opsReportRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.OPS_REPORT,
        MenuRoute.OPS_REPORTS,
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
      logger.error({ error }, 'Error fetching opsReports:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return opsReportRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching opsReport with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: OpsReportUpdatePayload,
    actor: ApprovalActor
  ): Promise<OpsReportMutationResult | null> {
    try {
      const existing = await opsReportRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.OPS_REPORT,
          menuRoute: MenuRoute.OPS_REPORTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.opsReportToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadOpsReport(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`OpsReport updated: id ${id}`);
      } else {
        logger.info(`OpsReport update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating opsReport with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<OpsReportMutationResult | null> {
    try {
      const existing = await opsReportRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('OpsReport is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.OPS_REPORT,
          menuRoute: MenuRoute.OPS_REPORTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.opsReportToSnapshot(existing),
        },
        (entityId) => this.loadOpsReport(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`OpsReport deleted (soft): id ${id}`);
      } else {
        logger.info(`OpsReport delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting opsReport with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: OpsReportQueryOptions = {}): Promise<{
    data: OpsReport[];
    pagination: OpsReportListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'report_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await opsReportRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active opsReports:');
      throw error;
    }
  }

  async exportToExcel(options: OpsReportExportOptions = {}): Promise<OpsReportExportResult> {
    try {
      const filter: OpsReportListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await opsReportRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        report_name: record.reportName,


        store_name: record.storeName,


        period: record.period,


        prepared_by: record.preparedBy,


        summary: record.summary,


        status: record.status === OpsReportStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'OpsReports',
        columns: OPS_REPORT_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`OpsReport export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('ops-reports-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting opsReports to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<OpsReport | null> {
    try {
      const existing = await opsReportRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toOpsReportStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await opsReportRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`OpsReport status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating opsReport status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(OPS_REPORT_IMPORT_COLUMNS, format, 'ops-reports');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, OPS_REPORT_IMPORT_COLUMNS.map(({ key }) => key));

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


        const period = String(row.period || '').trim();

        if (!period) {
          throw new Error('period is required');
        }


        const prepared_by = String(row.prepared_by || '').trim();

        if (!prepared_by) {
          throw new Error('prepared_by is required');
        }


        const summary = String(row.summary || '').trim();

        if (!summary) {
          throw new Error('summary is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          report_name,

          store_name,

          period,

          prepared_by,

          summary,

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
      ApprovalEntityType.OPS_REPORT,
      'opsReport',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.OPS_REPORT,
      'opsReport',
      actor,
      reason
    );
  }
}

export default new OpsReportService();
