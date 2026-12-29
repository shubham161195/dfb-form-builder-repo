
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { ShiftRoster, Prisma } from '@prisma/client';
import { ShiftRosterStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toShiftRosterStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  SHIFT_ROSTER_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { ShiftRosterListFilter } from '@repositories/shift-roster.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import shiftRosterRepository from '@repositories/shift-roster.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const SHIFT_ROSTER_IMPORT_COLUMNS = [

  { key: 'staff_name', sample: 'Sample' },

  { key: 'shift_day', sample: 'Sample' },

  { key: 'shift_date', sample: 'Sample' },

  { key: 'start_time', sample: 'Sample' },

  { key: 'end_time', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface ShiftRosterQueryOptions {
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

type ShiftRosterCreatePayload = {

  staff_name: string;

  shift_day: string;

  shift_date: string;

  start_time: string;

  end_time: string;

  store_name: string;

  status?: 'active' | 'inactive';
};

type ShiftRosterUpdatePayload = Partial<ShiftRosterCreatePayload>;

export interface ShiftRosterListResult {
  data: ShiftRoster[];
  pagination: PaginatedResult<ShiftRoster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type ShiftRosterMutationResult = ApprovalMutationResult<ShiftRoster>;

export type ShiftRosterExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface ShiftRosterExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class ShiftRosterService {
  private normalizeStatus(status?: string): ShiftRosterStatus {
    return status?.toLowerCase() === 'inactive' ? ShiftRosterStatus.INACTIVE : ShiftRosterStatus.ACTIVE;
  }

  private buildCreatePayload(data: ShiftRosterCreatePayload): Record<string, unknown> {
    return {

      staffName: data.staff_name,

      shiftDay: data.shift_day,

      shiftDate: data.shift_date,

      startTime: data.start_time,

      endTime: data.end_time,

      storeName: data.store_name,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: ShiftRosterUpdatePayload): Record<string, unknown> {
    return {

      staffName: data.staff_name !== undefined
        ? data.staff_name
        : undefined,

      shiftDay: data.shift_day !== undefined
        ? data.shift_day
        : undefined,

      shiftDate: data.shift_date !== undefined
        ? data.shift_date
        : undefined,

      startTime: data.start_time !== undefined
        ? data.start_time
        : undefined,

      endTime: data.end_time !== undefined
        ? data.end_time
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private shiftRosterToSnapshot(record: ShiftRoster): Record<string, unknown> {
    return {

      staffName: record.staffName,

      shiftDay: record.shiftDay,

      shiftDate: record.shiftDate,

      startTime: record.startTime,

      endTime: record.endTime,

      storeName: record.storeName,

      status: record.status.toLowerCase(),
    };
  }

  private async loadShiftRoster(entityId: number): Promise<ShiftRoster> {
    const record = await shiftRosterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`ShiftRoster ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: ShiftRosterCreatePayload, actor: ApprovalActor): Promise<ShiftRosterMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.SHIFT_ROSTER,
          menuRoute: MenuRoute.SHIFT_ROSTERS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadShiftRoster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ShiftRoster created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`ShiftRoster create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating shiftRoster:');
      throw error;
    }
  }

  async findAll(options: ShiftRosterQueryOptions = {}): Promise<ShiftRosterListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'staff_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await shiftRosterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.SHIFT_ROSTER,
        MenuRoute.SHIFT_ROSTERS,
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
      logger.error({ error }, 'Error fetching shiftRosters:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return shiftRosterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching shiftRoster with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: ShiftRosterUpdatePayload,
    actor: ApprovalActor
  ): Promise<ShiftRosterMutationResult | null> {
    try {
      const existing = await shiftRosterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.SHIFT_ROSTER,
          menuRoute: MenuRoute.SHIFT_ROSTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.shiftRosterToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadShiftRoster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ShiftRoster updated: id ${id}`);
      } else {
        logger.info(`ShiftRoster update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating shiftRoster with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<ShiftRosterMutationResult | null> {
    try {
      const existing = await shiftRosterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('ShiftRoster is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.SHIFT_ROSTER,
          menuRoute: MenuRoute.SHIFT_ROSTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.shiftRosterToSnapshot(existing),
        },
        (entityId) => this.loadShiftRoster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ShiftRoster deleted (soft): id ${id}`);
      } else {
        logger.info(`ShiftRoster delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting shiftRoster with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: ShiftRosterQueryOptions = {}): Promise<{
    data: ShiftRoster[];
    pagination: ShiftRosterListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'staff_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await shiftRosterRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active shiftRosters:');
      throw error;
    }
  }

  async exportToExcel(options: ShiftRosterExportOptions = {}): Promise<ShiftRosterExportResult> {
    try {
      const filter: ShiftRosterListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await shiftRosterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        staff_name: record.staffName,


        shift_day: record.shiftDay,


        shift_date: record.shiftDate,


        start_time: record.startTime,


        end_time: record.endTime,


        store_name: record.storeName,


        status: record.status === ShiftRosterStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'ShiftRosters',
        columns: SHIFT_ROSTER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`ShiftRoster export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('shift-rosters-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting shiftRosters to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<ShiftRoster | null> {
    try {
      const existing = await shiftRosterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toShiftRosterStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await shiftRosterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`ShiftRoster status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating shiftRoster status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(SHIFT_ROSTER_IMPORT_COLUMNS, format, 'shift-rosters');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, SHIFT_ROSTER_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const staff_name = String(row.staff_name || '').trim();

        if (!staff_name) {
          throw new Error('staff_name is required');
        }


        const shift_day = String(row.shift_day || '').trim();

        if (!shift_day) {
          throw new Error('shift_day is required');
        }


        const shift_date = String(row.shift_date || '').trim();

        if (!shift_date) {
          throw new Error('shift_date is required');
        }


        const start_time = String(row.start_time || '').trim();

        if (!start_time) {
          throw new Error('start_time is required');
        }


        const end_time = String(row.end_time || '').trim();

        if (!end_time) {
          throw new Error('end_time is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          staff_name,

          shift_day,

          shift_date,

          start_time,

          end_time,

          store_name,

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
      ApprovalEntityType.SHIFT_ROSTER,
      'shiftRoster',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.SHIFT_ROSTER,
      'shiftRoster',
      actor,
      reason
    );
  }
}

export default new ShiftRosterService();
