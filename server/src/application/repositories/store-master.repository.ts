
/**
 * StoreMaster Repository
 * Data access layer for storeMaster operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { StoreMaster, Prisma } from '@prisma/client';
import { StoreMasterStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/storeMaster-search.json';
const FALLBACK_SEARCH_FIELDS = ['storeType', 'storeName', 'storeOwnerName', 'blCode', 'email', 'phone', 'timeZone', 'storeFormat', 'openingTime', 'closingTime', 'gstNumber', 'fssaiNumber', 'fssaiDocument', 'pincode', 'state', 'district', 'city', 'address', 'pricingGroup', 'loyaltyEligibility', 'centralSupplier', 'localInventoryList', 'deactivationDocument'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['storeType', 'storeName', 'storeOwnerName', 'blCode', 'email', 'phone', 'timeZone', 'storeFormat', 'openingTime', 'closingTime', 'gstNumber', 'fssaiNumber', 'fssaiDocument', 'pincode', 'state', 'district', 'city', 'address', 'pricingGroup', 'loyaltyEligibility', 'centralSupplier', 'localInventoryList', 'deactivationDocument']);

export type StoreMasterListFilter = {
  search?: string;
  status?: StoreMasterStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.StoreMasterOrderByWithRelationInput> = {
  id: 'id',

  store_type: 'storeType',

  storeType: 'storeType',


  store_id: 'storeId',

  storeId: 'storeId',


  store_name: 'storeName',

  storeName: 'storeName',


  store_owner_name: 'storeOwnerName',

  storeOwnerName: 'storeOwnerName',


  bl_code: 'blCode',

  blCode: 'blCode',


  email: 'email',


  phone: 'phone',


  time_zone: 'timeZone',

  timeZone: 'timeZone',


  store_format: 'storeFormat',

  storeFormat: 'storeFormat',


  opening_time: 'openingTime',

  openingTime: 'openingTime',


  closing_time: 'closingTime',

  closingTime: 'closingTime',


  gst_number: 'gstNumber',

  gstNumber: 'gstNumber',


  fssai_number: 'fssaiNumber',

  fssaiNumber: 'fssaiNumber',


  fssai_document: 'fssaiDocument',

  fssaiDocument: 'fssaiDocument',


  compliance_documents: 'complianceDocuments',

  complianceDocuments: 'complianceDocuments',


  pincode: 'pincode',


  state: 'state',


  district: 'district',


  city: 'city',


  address: 'address',


  pricing_group: 'pricingGroup',

  pricingGroup: 'pricingGroup',


  loyalty_eligibility: 'loyaltyEligibility',

  loyaltyEligibility: 'loyaltyEligibility',


  allowed_devices: 'allowedDevices',

  allowedDevices: 'allowedDevices',


  central_supplier: 'centralSupplier',

  centralSupplier: 'centralSupplier',


  local_inventory_list: 'localInventoryList',

  localInventoryList: 'localInventoryList',


  deactivation_document: 'deactivationDocument',

  deactivationDocument: 'deactivationDocument',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.StoreMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { storeType: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): StoreMasterStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in StoreMasterStatus ? (normalized as StoreMasterStatus) : undefined;
}

/** Repository for storeMaster CRUD queries */
export class StoreMasterRepository extends BaseRepository<StoreMaster> {
  /** Initialize repository against the storeMaster Prisma model */
  constructor() {
    super('storeMaster');
  }

  private async buildListWhere(filter?: StoreMasterListFilter): Promise<Prisma.StoreMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.StoreMasterWhereInput>({})
      : withApprovedOnly<Prisma.StoreMasterWhereInput>({});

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

  async findById(id: number | string): Promise<StoreMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.storeMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: StoreMasterStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeMaster by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<StoreMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.storeMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeMaster by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<StoreMaster | null> {
    try {
      return await prisma.storeMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding storeMaster by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: StoreMasterListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.storeMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.storeMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding storeMaster records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: StoreMasterListFilter): Promise<StoreMaster[]> {
    try {
      return await prisma.storeMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeMaster records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<StoreMasterListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: StoreMasterStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create storeMaster
   */
  async create(data: Prisma.StoreMasterCreateInput): Promise<StoreMaster> {
    try {
      return await prisma.storeMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating storeMaster:');
      throw error;
    }
  }

  /**
   * Update storeMaster
   */
  async update(id: number, data: Prisma.StoreMasterUpdateInput): Promise<StoreMaster> {
    try {
      return await prisma.storeMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating storeMaster:');
      throw error;
    }
  }

  /**
   * Soft delete storeMaster by setting deleted_at
   */
  async softDeleteStoreMaster(id: number): Promise<StoreMaster> {
    return super.softDelete(id);
  }



  /**
   * Check if code exists
   */
  async codeExists(code: string, excludeId?: number): Promise<boolean> {
    try {
      const codeField = 'blCode';
      const where = withNotDeleted<Prisma.StoreMasterWhereInput>({
        [codeField]: code,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      } as Prisma.StoreMasterWhereInput);

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.storeMaster.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if storeMaster code exists:');
      throw error;
    }
  }

  /**
   * Find storeMaster by code including soft-deleted rows (for import upsert).
   */
  async findByCodeForImport(code: string): Promise<StoreMaster | null> {
    try {
      return await prisma.storeMaster.findFirst({
        where: {
          blCode: code,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeMaster by code for import:');
      throw error;
    }
  }



}

/**
 * Singleton repository instance used across the application.
 */
const storeMasterRepository = new StoreMasterRepository();

export default storeMasterRepository;
