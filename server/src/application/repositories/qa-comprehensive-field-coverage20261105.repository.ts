
/**
 * QaComprehensiveFieldCoverage20261105 Repository
 * Data access layer for qaComprehensiveFieldCoverage20261105 operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { QaComprehensiveFieldCoverage20261105, Prisma } from '@prisma/client';
import { QaComprehensiveFieldCoverage20261105Status } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/qaComprehensiveFieldCoverage20261105-search.json';
const FALLBACK_SEARCH_FIELDS = ['fullName', 'contactMethod', 'fileUpload', 'themeColor', 'startDate', 'appointment', 'emailAddress', 'internalToken', 'billingMonth', 'accountPassword', 'searchTerm', 'telephone', 'preferredTime', 'website', 'reportingWeek'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['fullName', 'contactMethod', 'fileUpload', 'themeColor', 'startDate', 'appointment', 'emailAddress', 'internalToken', 'billingMonth', 'accountPassword', 'searchTerm', 'telephone', 'preferredTime', 'website', 'reportingWeek']);

export type QaComprehensiveFieldCoverage20261105ListFilter = {
  search?: string;
  status?: QaComprehensiveFieldCoverage20261105Status | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.QaComprehensiveFieldCoverage20261105OrderByWithRelationInput> = {
  id: 'id',

  state: 'state',


  district: 'district',


  city: 'city',


  full_name: 'fullName',

  fullName: 'fullName',


  contact_method: 'contactMethod',

  contactMethod: 'contactMethod',


  file_upload: 'fileUpload',

  fileUpload: 'fileUpload',


  theme_color: 'themeColor',

  themeColor: 'themeColor',


  start_date: 'startDate',

  startDate: 'startDate',


  appointment: 'appointment',


  email_address: 'emailAddress',

  emailAddress: 'emailAddress',


  internal_token: 'internalToken',

  internalToken: 'internalToken',


  billing_month: 'billingMonth',

  billingMonth: 'billingMonth',


  age: 'age',


  account_password: 'accountPassword',

  accountPassword: 'accountPassword',


  satisfaction: 'satisfaction',


  search_term: 'searchTerm',

  searchTerm: 'searchTerm',


  telephone: 'telephone',


  preferred_time: 'preferredTime',

  preferredTime: 'preferredTime',


  website: 'website',


  reporting_week: 'reportingWeek',

  reportingWeek: 'reportingWeek',


  interests: 'interests',

  multi_select: 'multiSelect',

  multiSelect: 'multiSelect',

  multi_image: 'multiImage',

  multiImage: 'multiImage',

  multi_file: 'multiFile',

  multiFile: 'multiFile',

  table: 'tableData',

  tableData: 'tableData',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.QaComprehensiveFieldCoverage20261105OrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { state: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): QaComprehensiveFieldCoverage20261105Status | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in QaComprehensiveFieldCoverage20261105Status ? (normalized as QaComprehensiveFieldCoverage20261105Status) : undefined;
}

/** Repository for qaComprehensiveFieldCoverage20261105 CRUD queries */
export class QaComprehensiveFieldCoverage20261105Repository extends BaseRepository<QaComprehensiveFieldCoverage20261105> {
  /** Initialize repository against the qaComprehensiveFieldCoverage20261105 Prisma model */
  constructor() {
    super('qaComprehensiveFieldCoverage20261105');
  }

  private async buildListWhere(filter?: QaComprehensiveFieldCoverage20261105ListFilter): Promise<Prisma.QaComprehensiveFieldCoverage20261105WhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.QaComprehensiveFieldCoverage20261105WhereInput>({})
      : withApprovedOnly<Prisma.QaComprehensiveFieldCoverage20261105WhereInput>({});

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

  async findById(id: number | string): Promise<QaComprehensiveFieldCoverage20261105 | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.qaComprehensiveFieldCoverage20261105.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: QaComprehensiveFieldCoverage20261105Status.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding qaComprehensiveFieldCoverage20261105 by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<QaComprehensiveFieldCoverage20261105 | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.qaComprehensiveFieldCoverage20261105.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding qaComprehensiveFieldCoverage20261105 by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<QaComprehensiveFieldCoverage20261105 | null> {
    try {
      return await prisma.qaComprehensiveFieldCoverage20261105.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding qaComprehensiveFieldCoverage20261105 by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: QaComprehensiveFieldCoverage20261105ListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.qaComprehensiveFieldCoverage20261105.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.qaComprehensiveFieldCoverage20261105.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding qaComprehensiveFieldCoverage20261105 records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: QaComprehensiveFieldCoverage20261105ListFilter): Promise<QaComprehensiveFieldCoverage20261105[]> {
    try {
      return await prisma.qaComprehensiveFieldCoverage20261105.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding qaComprehensiveFieldCoverage20261105 records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<QaComprehensiveFieldCoverage20261105ListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: QaComprehensiveFieldCoverage20261105Status.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create qaComprehensiveFieldCoverage20261105
   */
  async create(data: Prisma.QaComprehensiveFieldCoverage20261105CreateInput): Promise<QaComprehensiveFieldCoverage20261105> {
    try {
      return await prisma.qaComprehensiveFieldCoverage20261105.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating qaComprehensiveFieldCoverage20261105:');
      throw error;
    }
  }

  /**
   * Update qaComprehensiveFieldCoverage20261105
   */
  async update(id: number, data: Prisma.QaComprehensiveFieldCoverage20261105UpdateInput): Promise<QaComprehensiveFieldCoverage20261105> {
    try {
      return await prisma.qaComprehensiveFieldCoverage20261105.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating qaComprehensiveFieldCoverage20261105:');
      throw error;
    }
  }

  /**
   * Soft delete qaComprehensiveFieldCoverage20261105 by setting deleted_at
   */
  async softDeleteQaComprehensiveFieldCoverage20261105(id: number): Promise<QaComprehensiveFieldCoverage20261105> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const qaComprehensiveFieldCoverage20261105Repository = new QaComprehensiveFieldCoverage20261105Repository();

export default qaComprehensiveFieldCoverage20261105Repository;
