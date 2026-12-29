
/**
 * OpsReport Repository
 * Data access layer for opsReport operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { OpsReport, Prisma } from '@prisma/client';
import { OpsReportStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/opsReport-search.json';
const FALLBACK_SEARCH_FIELDS = ['reportName', 'storeName', 'period', 'preparedBy', 'summary'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['reportName', 'storeName', 'period', 'preparedBy', 'summary']);

export type OpsReportListFilter = {
  search?: string;
  status?: OpsReportStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.OpsReportOrderByWithRelationInput> = {
  id: 'id',

  report_name: 'reportName',

  reportName: 'reportName',


  store_name: 'storeName',

  storeName: 'storeName',


  period: 'period',


  prepared_by: 'preparedBy',

  preparedBy: 'preparedBy',


  summary: 'summary',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.OpsReportOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { reportName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): OpsReportStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in OpsReportStatus ? (normalized as OpsReportStatus) : undefined;
}

/** Repository for opsReport CRUD queries */
export class OpsReportRepository extends BaseRepository<OpsReport> {
  /** Initialize repository against the opsReport Prisma model */
  constructor() {
    super('opsReport');
  }

  private async buildListWhere(filter?: OpsReportListFilter): Promise<Prisma.OpsReportWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.OpsReportWhereInput>({})
      : withApprovedOnly<Prisma.OpsReportWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson({
        configKey: SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_SEARCH_FIELDS,
        allowlist: [...SEARCH_FIELD_ALLOWLIST],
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

  async findById(id: number | string): Promise<OpsReport | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.opsReport.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: OpsReportStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding opsReport by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<OpsReport | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.opsReport.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding opsReport by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<OpsReport | null> {
    try {
      return await prisma.opsReport.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding opsReport by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: OpsReportListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.opsReport.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.opsReport.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding opsReport records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: OpsReportListFilter): Promise<OpsReport[]> {
    try {
      return await prisma.opsReport.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding opsReport records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<OpsReportListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: OpsReportStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create opsReport
   */
  async create(data: Prisma.OpsReportCreateInput): Promise<OpsReport> {
    try {
      return await prisma.opsReport.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating opsReport:');
      throw error;
    }
  }

  /**
   * Update opsReport
   */
  async update(id: number, data: Prisma.OpsReportUpdateInput): Promise<OpsReport> {
    try {
      return await prisma.opsReport.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating opsReport:');
      throw error;
    }
  }

  /**
   * Soft delete opsReport by setting deleted_at
   */
  async softDeleteOpsReport(id: number): Promise<OpsReport> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const opsReportRepository = new OpsReportRepository();

export default opsReportRepository;
