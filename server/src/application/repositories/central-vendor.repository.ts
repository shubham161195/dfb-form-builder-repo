
/**
 * CentralVendor Repository
 * Data access layer for centralVendor operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { CentralVendor, Prisma } from '@prisma/client';
import { CentralVendorStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/centralVendor-search.json';
const FALLBACK_SEARCH_FIELDS = ['vendorName', 'vendorId', 'contactPerson', 'email', 'phone', 'gstNumber', 'bankAccount', 'address', 'complianceDocument', 'contractReference', 'skuMapping'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['vendorName', 'vendorId', 'contactPerson', 'email', 'phone', 'gstNumber', 'bankAccount', 'address', 'complianceDocument', 'contractReference', 'skuMapping']);

export type CentralVendorListFilter = {
  search?: string;
  status?: CentralVendorStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.CentralVendorOrderByWithRelationInput> = {
  id: 'id',

  vendor_name: 'vendorName',

  vendorName: 'vendorName',


  vendor_id: 'vendorId',

  vendorId: 'vendorId',


  contact_person: 'contactPerson',

  contactPerson: 'contactPerson',


  email: 'email',


  phone: 'phone',


  gst_number: 'gstNumber',

  gstNumber: 'gstNumber',


  bank_account: 'bankAccount',

  bankAccount: 'bankAccount',


  address: 'address',


  compliance_document: 'complianceDocument',

  complianceDocument: 'complianceDocument',


  contract_reference: 'contractReference',

  contractReference: 'contractReference',


  sku_mapping: 'skuMapping',

  skuMapping: 'skuMapping',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.CentralVendorOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { vendorName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): CentralVendorStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in CentralVendorStatus ? (normalized as CentralVendorStatus) : undefined;
}

/** Repository for centralVendor CRUD queries */
export class CentralVendorRepository extends BaseRepository<CentralVendor> {
  /** Initialize repository against the centralVendor Prisma model */
  constructor() {
    super('centralVendor');
  }

  private async buildListWhere(filter?: CentralVendorListFilter): Promise<Prisma.CentralVendorWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.CentralVendorWhereInput>({})
      : withApprovedOnly<Prisma.CentralVendorWhereInput>({});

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

  async findById(id: number | string): Promise<CentralVendor | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.centralVendor.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: CentralVendorStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding centralVendor by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<CentralVendor | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.centralVendor.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding centralVendor by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<CentralVendor | null> {
    try {
      return await prisma.centralVendor.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding centralVendor by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: CentralVendorListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.centralVendor.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.centralVendor.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding centralVendor records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: CentralVendorListFilter): Promise<CentralVendor[]> {
    try {
      return await prisma.centralVendor.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding centralVendor records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<CentralVendorListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: CentralVendorStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create centralVendor
   */
  async create(data: Prisma.CentralVendorCreateInput): Promise<CentralVendor> {
    try {
      return await prisma.centralVendor.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating centralVendor:');
      throw error;
    }
  }

  /**
   * Update centralVendor
   */
  async update(id: number, data: Prisma.CentralVendorUpdateInput): Promise<CentralVendor> {
    try {
      return await prisma.centralVendor.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating centralVendor:');
      throw error;
    }
  }

  /**
   * Soft delete centralVendor by setting deleted_at
   */
  async softDeleteCentralVendor(id: number): Promise<CentralVendor> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const centralVendorRepository = new CentralVendorRepository();

export default centralVendorRepository;
