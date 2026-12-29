
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { StoreDevice, Prisma } from '@prisma/client';
import { StoreDeviceStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toStoreDeviceStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  STORE_DEVICE_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { StoreDeviceListFilter } from '@repositories/store-device.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import storeDeviceRepository from '@repositories/store-device.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const STORE_DEVICE_IMPORT_COLUMNS = [

  { key: 'device_type', sample: 'Sample' },

  { key: 'device_id', sample: 'Sample' },

  { key: 'serial_number', sample: 'Sample' },

  { key: 'model_name', sample: 'Sample' },

  { key: 'device_status', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'install_date', sample: 'Sample' },

  { key: 'warranty_until', sample: 'Sample' },

  { key: 'ownership', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface StoreDeviceQueryOptions {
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

type StoreDeviceCreatePayload = {

  device_type: string;

  device_id: string;

  serial_number: string;

  model_name: string;

  device_status: string;

  store_name: string;

  install_date: string;

  warranty_until: string;

  ownership: string;

  status?: 'active' | 'inactive';
};

type StoreDeviceUpdatePayload = Partial<StoreDeviceCreatePayload>;

export interface StoreDeviceListResult {
  data: StoreDevice[];
  pagination: PaginatedResult<StoreDevice>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type StoreDeviceMutationResult = ApprovalMutationResult<StoreDevice>;

export type StoreDeviceExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface StoreDeviceExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class StoreDeviceService {
  private normalizeStatus(status?: string): StoreDeviceStatus {
    return status?.toLowerCase() === 'inactive' ? StoreDeviceStatus.INACTIVE : StoreDeviceStatus.ACTIVE;
  }

  private buildCreatePayload(data: StoreDeviceCreatePayload): Record<string, unknown> {
    return {

      deviceType: data.device_type,

      deviceId: data.device_id,

      serialNumber: data.serial_number,

      modelName: data.model_name,

      deviceStatus: data.device_status,

      storeName: data.store_name,

      installDate: data.install_date,

      warrantyUntil: data.warranty_until,

      ownership: data.ownership,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: StoreDeviceUpdatePayload): Record<string, unknown> {
    return {

      deviceType: data.device_type !== undefined
        ? data.device_type
        : undefined,

      deviceId: data.device_id !== undefined
        ? data.device_id
        : undefined,

      serialNumber: data.serial_number !== undefined
        ? data.serial_number
        : undefined,

      modelName: data.model_name !== undefined
        ? data.model_name
        : undefined,

      deviceStatus: data.device_status !== undefined
        ? data.device_status
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      installDate: data.install_date !== undefined
        ? data.install_date
        : undefined,

      warrantyUntil: data.warranty_until !== undefined
        ? data.warranty_until
        : undefined,

      ownership: data.ownership !== undefined
        ? data.ownership
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private storeDeviceToSnapshot(record: StoreDevice): Record<string, unknown> {
    return {

      deviceType: record.deviceType,

      deviceId: record.deviceId,

      serialNumber: record.serialNumber,

      modelName: record.modelName,

      deviceStatus: record.deviceStatus,

      storeName: record.storeName,

      installDate: record.installDate,

      warrantyUntil: record.warrantyUntil,

      ownership: record.ownership,

      status: record.status.toLowerCase(),
    };
  }

  private async loadStoreDevice(entityId: number): Promise<StoreDevice> {
    const record = await storeDeviceRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`StoreDevice ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: StoreDeviceCreatePayload, actor: ApprovalActor): Promise<StoreDeviceMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.STORE_DEVICE,
          menuRoute: MenuRoute.STORE_DEVICES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadStoreDevice(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreDevice created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`StoreDevice create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating storeDevice:');
      throw error;
    }
  }

  async findAll(options: StoreDeviceQueryOptions = {}): Promise<StoreDeviceListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'device_type',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await storeDeviceRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.STORE_DEVICE,
        MenuRoute.STORE_DEVICES,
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
      logger.error({ error }, 'Error fetching storeDevices:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return storeDeviceRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching storeDevice with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: StoreDeviceUpdatePayload,
    actor: ApprovalActor
  ): Promise<StoreDeviceMutationResult | null> {
    try {
      const existing = await storeDeviceRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.STORE_DEVICE,
          menuRoute: MenuRoute.STORE_DEVICES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeDeviceToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadStoreDevice(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreDevice updated: id ${id}`);
      } else {
        logger.info(`StoreDevice update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating storeDevice with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<StoreDeviceMutationResult | null> {
    try {
      const existing = await storeDeviceRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('StoreDevice is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.STORE_DEVICE,
          menuRoute: MenuRoute.STORE_DEVICES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeDeviceToSnapshot(existing),
        },
        (entityId) => this.loadStoreDevice(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreDevice deleted (soft): id ${id}`);
      } else {
        logger.info(`StoreDevice delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting storeDevice with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: StoreDeviceQueryOptions = {}): Promise<{
    data: StoreDevice[];
    pagination: StoreDeviceListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'device_type',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await storeDeviceRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active storeDevices:');
      throw error;
    }
  }

  async exportToExcel(options: StoreDeviceExportOptions = {}): Promise<StoreDeviceExportResult> {
    try {
      const filter: StoreDeviceListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await storeDeviceRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        device_type: record.deviceType,


        device_id: record.deviceId,


        serial_number: record.serialNumber,


        model_name: record.modelName,


        device_status: record.deviceStatus,


        store_name: record.storeName,


        install_date: record.installDate,


        warranty_until: record.warrantyUntil,


        ownership: record.ownership,


        status: record.status === StoreDeviceStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'StoreDevices',
        columns: STORE_DEVICE_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`StoreDevice export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('store-devices-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting storeDevices to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<StoreDevice | null> {
    try {
      const existing = await storeDeviceRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toStoreDeviceStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await storeDeviceRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`StoreDevice status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating storeDevice status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(STORE_DEVICE_IMPORT_COLUMNS, format, 'store-devices');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, STORE_DEVICE_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const device_type = String(row.device_type || '').trim();

        if (!device_type) {
          throw new Error('device_type is required');
        }


        const device_id = String(row.device_id || '').trim();

        if (!device_id) {
          throw new Error('device_id is required');
        }


        const serial_number = String(row.serial_number || '').trim();

        if (!serial_number) {
          throw new Error('serial_number is required');
        }


        const model_name = String(row.model_name || '').trim();

        if (!model_name) {
          throw new Error('model_name is required');
        }


        const device_status = String(row.device_status || '').trim();

        if (!device_status) {
          throw new Error('device_status is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const install_date = String(row.install_date || '').trim();

        if (!install_date) {
          throw new Error('install_date is required');
        }


        const warranty_until = String(row.warranty_until || '').trim();

        if (!warranty_until) {
          throw new Error('warranty_until is required');
        }


        const ownership = String(row.ownership || '').trim();

        if (!ownership) {
          throw new Error('ownership is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          device_type,

          device_id,

          serial_number,

          model_name,

          device_status,

          store_name,

          install_date,

          warranty_until,

          ownership,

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
      ApprovalEntityType.STORE_DEVICE,
      'storeDevice',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.STORE_DEVICE,
      'storeDevice',
      actor,
      reason
    );
  }
}

export default new StoreDeviceService();
