
/**
 * StoreDevice Repository
 * Data access layer for storeDevice operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { StoreDevice, Prisma } from '@prisma/client';
import { StoreDeviceStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/storeDevice-search.json';
const FALLBACK_SEARCH_FIELDS = ['deviceType', 'deviceId', 'serialNumber', 'modelName', 'deviceStatus', 'storeName', 'installDate', 'warrantyUntil', 'ownership'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['deviceType', 'deviceId', 'serialNumber', 'modelName', 'deviceStatus', 'storeName', 'installDate', 'warrantyUntil', 'ownership']);

export type StoreDeviceListFilter = {
  search?: string;
  status?: StoreDeviceStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.StoreDeviceOrderByWithRelationInput> = {
  id: 'id',

  device_type: 'deviceType',

  deviceType: 'deviceType',


  device_id: 'deviceId',

  deviceId: 'deviceId',


  serial_number: 'serialNumber',

  serialNumber: 'serialNumber',


  model_name: 'modelName',

  modelName: 'modelName',


  device_status: 'deviceStatus',

  deviceStatus: 'deviceStatus',


  store_name: 'storeName',

  storeName: 'storeName',


  install_date: 'installDate',

  installDate: 'installDate',


  warranty_until: 'warrantyUntil',

  warrantyUntil: 'warrantyUntil',


  ownership: 'ownership',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.StoreDeviceOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { deviceType: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): StoreDeviceStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in StoreDeviceStatus ? (normalized as StoreDeviceStatus) : undefined;
}

/** Repository for storeDevice CRUD queries */
export class StoreDeviceRepository extends BaseRepository<StoreDevice> {
  /** Initialize repository against the storeDevice Prisma model */
  constructor() {
    super('storeDevice');
  }

  private async buildListWhere(filter?: StoreDeviceListFilter): Promise<Prisma.StoreDeviceWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.StoreDeviceWhereInput>({})
      : withApprovedOnly<Prisma.StoreDeviceWhereInput>({});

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

  async findById(id: number | string): Promise<StoreDevice | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.storeDevice.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: StoreDeviceStatus.ACTIVE,
        }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeDevice by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<StoreDevice | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.storeDevice.findFirst({
        where: withApprovedOnly({ id: recordId }),

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeDevice by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<StoreDevice | null> {
    try {
      return await prisma.storeDevice.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding storeDevice by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: StoreDeviceListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.storeDevice.findMany({
          where,
          skip,
          take: limit,
          orderBy,

        }),
        prisma.storeDevice.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding storeDevice records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: StoreDeviceListFilter): Promise<StoreDevice[]> {
    try {
      return await prisma.storeDevice.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,

      });
    } catch (error) {
      logger.error({ error }, 'Error finding storeDevice records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<StoreDeviceListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: StoreDeviceStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create storeDevice
   */
  async create(data: Prisma.StoreDeviceCreateInput): Promise<StoreDevice> {
    try {
      return await prisma.storeDevice.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating storeDevice:');
      throw error;
    }
  }

  /**
   * Update storeDevice
   */
  async update(id: number, data: Prisma.StoreDeviceUpdateInput): Promise<StoreDevice> {
    try {
      return await prisma.storeDevice.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating storeDevice:');
      throw error;
    }
  }

  /**
   * Soft delete storeDevice by setting deleted_at
   */
  async softDeleteStoreDevice(id: number): Promise<StoreDevice> {
    return super.softDelete(id);
  }





}

/**
 * Singleton repository instance used across the application.
 */
const storeDeviceRepository = new StoreDeviceRepository();

export default storeDeviceRepository;
