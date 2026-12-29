
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { BosStore, Prisma } from '@prisma/client';
import { BosStoreStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toBosStoreStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  BOS_STORE_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { BosStoreListFilter } from '@repositories/bos-store.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import bosStoreRepository from '@repositories/bos-store.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const BOS_STORE_IMPORT_COLUMNS = [

  { key: 'store_name', sample: 'Sample' },

  { key: 'store_id', sample: 'Sample' },

  { key: 'delivery_enabled', sample: 'Sample' },

  { key: 'kiosk_enabled', sample: 'Sample' },

  { key: 'staff_count', sample: '1' },

  { key: 'local_vendor', sample: 'Sample' },

  { key: 'stock_alert', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface BosStoreQueryOptions {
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

type BosStoreCreatePayload = {

  store_name: string;

  store_id: string;

  delivery_enabled: string;

  kiosk_enabled: string;

  staff_count: number;

  local_vendor: string;

  stock_alert: string;

  status?: 'active' | 'inactive';
};

type BosStoreUpdatePayload = Partial<BosStoreCreatePayload>;

export interface BosStoreListResult {
  data: BosStore[];
  pagination: PaginatedResult<BosStore>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type BosStoreMutationResult = ApprovalMutationResult<BosStore>;

export type BosStoreExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface BosStoreExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class BosStoreService {
  private normalizeStatus(status?: string): BosStoreStatus {
    return status?.toLowerCase() === 'inactive' ? BosStoreStatus.INACTIVE : BosStoreStatus.ACTIVE;
  }

  private buildCreatePayload(data: BosStoreCreatePayload): Record<string, unknown> {
    return {

      storeName: data.store_name,

      storeId: data.store_id,

      deliveryEnabled: data.delivery_enabled,

      kioskEnabled: data.kiosk_enabled,

      staffCount: data.staff_count,

      localVendor: data.local_vendor,

      stockAlert: data.stock_alert,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: BosStoreUpdatePayload): Record<string, unknown> {
    return {

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      storeId: data.store_id !== undefined
        ? data.store_id
        : undefined,

      deliveryEnabled: data.delivery_enabled !== undefined
        ? data.delivery_enabled
        : undefined,

      kioskEnabled: data.kiosk_enabled !== undefined
        ? data.kiosk_enabled
        : undefined,

      staffCount: data.staff_count !== undefined
        ? data.staff_count
        : undefined,

      localVendor: data.local_vendor !== undefined
        ? data.local_vendor
        : undefined,

      stockAlert: data.stock_alert !== undefined
        ? data.stock_alert
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private bosStoreToSnapshot(record: BosStore): Record<string, unknown> {
    return {

      storeName: record.storeName,

      storeId: record.storeId,

      deliveryEnabled: record.deliveryEnabled,

      kioskEnabled: record.kioskEnabled,

      staffCount: record.staffCount,

      localVendor: record.localVendor,

      stockAlert: record.stockAlert,

      status: record.status.toLowerCase(),
    };
  }

  private async loadBosStore(entityId: number): Promise<BosStore> {
    const record = await bosStoreRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`BosStore ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: BosStoreCreatePayload, actor: ApprovalActor): Promise<BosStoreMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.BOS_STORE,
          menuRoute: MenuRoute.BOS_STORES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadBosStore(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`BosStore created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`BosStore create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating bosStore:');
      throw error;
    }
  }

  async findAll(options: BosStoreQueryOptions = {}): Promise<BosStoreListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'store_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await bosStoreRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.BOS_STORE,
        MenuRoute.BOS_STORES,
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
      logger.error({ error }, 'Error fetching bosStores:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return bosStoreRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching bosStore with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: BosStoreUpdatePayload,
    actor: ApprovalActor
  ): Promise<BosStoreMutationResult | null> {
    try {
      const existing = await bosStoreRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.BOS_STORE,
          menuRoute: MenuRoute.BOS_STORES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.bosStoreToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadBosStore(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`BosStore updated: id ${id}`);
      } else {
        logger.info(`BosStore update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating bosStore with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<BosStoreMutationResult | null> {
    try {
      const existing = await bosStoreRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('BosStore is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.BOS_STORE,
          menuRoute: MenuRoute.BOS_STORES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.bosStoreToSnapshot(existing),
        },
        (entityId) => this.loadBosStore(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`BosStore deleted (soft): id ${id}`);
      } else {
        logger.info(`BosStore delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting bosStore with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: BosStoreQueryOptions = {}): Promise<{
    data: BosStore[];
    pagination: BosStoreListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'store_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await bosStoreRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active bosStores:');
      throw error;
    }
  }

  async exportToExcel(options: BosStoreExportOptions = {}): Promise<BosStoreExportResult> {
    try {
      const filter: BosStoreListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await bosStoreRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        store_name: record.storeName,


        store_id: record.storeId,


        delivery_enabled: record.deliveryEnabled,


        kiosk_enabled: record.kioskEnabled,


        staff_count: record.staffCount,


        local_vendor: record.localVendor,


        stock_alert: record.stockAlert,


        status: record.status === BosStoreStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'BosStores',
        columns: BOS_STORE_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`BosStore export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('bos-stores-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting bosStores to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<BosStore | null> {
    try {
      const existing = await bosStoreRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toBosStoreStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await bosStoreRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`BosStore status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating bosStore status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(BOS_STORE_IMPORT_COLUMNS, format, 'bos-stores');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, BOS_STORE_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const store_id = String(row.store_id || '').trim();

        if (!store_id) {
          throw new Error('store_id is required');
        }


        const delivery_enabled = String(row.delivery_enabled || '').trim();

        if (!delivery_enabled) {
          throw new Error('delivery_enabled is required');
        }


        const kiosk_enabled = String(row.kiosk_enabled || '').trim();

        if (!kiosk_enabled) {
          throw new Error('kiosk_enabled is required');
        }


        const staff_countRaw = String(row.staff_count || '').trim();
        const staff_count = staff_countRaw === '' ? null : Number(staff_countRaw);
        if (staff_countRaw !== '' && Number.isNaN(staff_count)) {
          throw new Error('staff_count must be a number');
        }

        if (staff_count === null) {
          throw new Error('staff_count is required');
        }


        const local_vendor = String(row.local_vendor || '').trim();

        if (!local_vendor) {
          throw new Error('local_vendor is required');
        }


        const stock_alert = String(row.stock_alert || '').trim();

        if (!stock_alert) {
          throw new Error('stock_alert is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          store_name,

          store_id,

          delivery_enabled,

          kiosk_enabled,

          staff_count,

          local_vendor,

          stock_alert,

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
      ApprovalEntityType.BOS_STORE,
      'bosStore',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.BOS_STORE,
      'bosStore',
      actor,
      reason
    );
  }
}

export default new BosStoreService();
