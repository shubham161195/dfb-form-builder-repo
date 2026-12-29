
/**
 * VendorMaster Repository
 * Data access layer for vendor_master operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { VendorMaster, Prisma } from '@prisma/client';
import { VendorMasterStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/vendor-master-search.json';
const FALLBACK_SEARCH_FIELDS = ['name', 'description', 'phone1', 'phone2', 'email', 'addess', 'note'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set([
  'name',
  'description',
  'phone1',
  'phone2',
  'email',
  'addess',
  'note',
]);

export type VendorMasterListFilter = {
  search?: string;
  status?: VendorMasterStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.VendorMasterOrderByWithRelationInput> = {
  id: 'id',

  name: 'name',


  description: 'description',


  phone1: 'phone1',


  phone2: 'phone2',


  email: 'email',


  addess: 'addess',


  Note: 'note',

  note: 'note',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.VendorMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { name: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): VendorMasterStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in VendorMasterStatus ? (normalized as VendorMasterStatus) : undefined;
}

/** Repository for vendor_master CRUD queries */
export class VendorMasterRepository extends BaseRepository<VendorMaster> {
  /** Initialize repository against the vendorMaster Prisma model */
  constructor() {
    super('vendorMaster');
  }

  private async buildListWhere(filter?: VendorMasterListFilter): Promise<Prisma.VendorMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.VendorMasterWhereInput>({})
      : withApprovedOnly<Prisma.VendorMasterWhereInput>({});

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

  async findById(id: number | string): Promise<VendorMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.vendorMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: VendorMasterStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding vendor_master by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<VendorMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.vendorMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding vendor_master by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<VendorMaster | null> {
    try {
      return await prisma.vendorMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding vendor_master by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: VendorMasterListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.vendorMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.vendorMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding vendor_master records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: VendorMasterListFilter): Promise<VendorMaster[]> {
    try {
      return await prisma.vendorMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding vendor_master records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<VendorMasterListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: VendorMasterStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create vendor_master
   */
  async create(data: Prisma.VendorMasterCreateInput): Promise<VendorMaster> {
    try {
      return await prisma.vendorMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating vendor_master:');
      throw error;
    }
  }

  /**
   * Update vendor_master
   */
  async update(id: number, data: Prisma.VendorMasterUpdateInput): Promise<VendorMaster> {
    try {
      return await prisma.vendorMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating vendor_master:');
      throw error;
    }
  }

  /**
   * Soft delete vendor_master by setting deleted_at
   */
  async softDeleteVendorMaster(id: number): Promise<VendorMaster> {
    return super.softDelete(id);
  }





  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.VendorMasterWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.vendorMaster.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if vendor_master name exists:');
      throw error;
    }
  }

  /**
   * Find vendor_master by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<VendorMaster | null> {
    try {
      return await prisma.vendorMaster.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding vendor_master by name for import:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const vendorMasterRepository = new VendorMasterRepository();

export default vendorMasterRepository;
