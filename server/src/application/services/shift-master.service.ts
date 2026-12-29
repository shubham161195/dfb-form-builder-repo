import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { ShiftMaster, Prisma } from '@prisma/client';
import { ShiftMasterStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toShiftMasterStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  SHIFT_MASTER_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { ShiftMasterListFilter } from '@repositories/shift-master.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import shiftMasterRepository from '@repositories/shift-master.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const SHIFT_MASTER_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'star_time', sample: '1' },

  { key: 'end_time', sample: '1' },

  { key: 'branch_id', sample: '1' },

  { key: 'status', sample: 'active' },
];

interface ShiftMasterQueryOptions {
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

type ShiftMasterCreatePayload = {

  name: string;

  star_time: number;

  end_time: number;

  branch_id?: number | null;

  status?: 'active' | 'inactive';
};

type ShiftMasterUpdatePayload = Partial<ShiftMasterCreatePayload>;

export interface ShiftMasterListResult {
  data: ShiftMaster[];
  pagination: PaginatedResult<ShiftMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type ShiftMasterMutationResult = ApprovalMutationResult<ShiftMaster>;

export type ShiftMasterExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface ShiftMasterExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class ShiftMasterService {
  private normalizeStatus(status?: string): ShiftMasterStatus {
    return status?.toLowerCase() === 'inactive' ? ShiftMasterStatus.INACTIVE : ShiftMasterStatus.ACTIVE;
  }

  private buildCreatePayload(data: ShiftMasterCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      starTime: data.star_time,

      endTime: data.end_time,

      branchId: data.branch_id ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: ShiftMasterUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      starTime: data.star_time !== undefined
        ? data.star_time
        : undefined,

      endTime: data.end_time !== undefined
        ? data.end_time
        : undefined,

      branchId: data.branch_id !== undefined
        ? data.branch_id
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private shiftMasterToSnapshot(record: ShiftMaster): Record<string, unknown> {
    return {

      name: record.name,

      starTime: record.starTime,

      endTime: record.endTime,

      branchId: record.branchId,

      status: record.status.toLowerCase(),
    };
  }

  private async loadShiftMaster(entityId: number): Promise<ShiftMaster> {
    const record = await shiftMasterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`ShiftMaster ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: ShiftMasterCreatePayload, actor: ApprovalActor): Promise<ShiftMasterMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.SHIFT_MASTER,
          menuRoute: MenuRoute.SHIFT_MASTERS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadShiftMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ShiftMaster created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`ShiftMaster create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating shift_master:');
      throw error;
    }
  }

  async findAll(options: ShiftMasterQueryOptions = {}): Promise<ShiftMasterListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await shiftMasterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.SHIFT_MASTER,
        MenuRoute.SHIFT_MASTERS,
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
      logger.error({ error }, 'Error fetching shift_masters:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return shiftMasterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching shift_master with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: ShiftMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<ShiftMasterMutationResult | null> {
    try {
      const existing = await shiftMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.SHIFT_MASTER,
          menuRoute: MenuRoute.SHIFT_MASTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.shiftMasterToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadShiftMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ShiftMaster updated: id ${id}`);
      } else {
        logger.info(`ShiftMaster update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating shift_master with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<ShiftMasterMutationResult | null> {
    try {
      const existing = await shiftMasterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('ShiftMaster is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.SHIFT_MASTER,
          menuRoute: MenuRoute.SHIFT_MASTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.shiftMasterToSnapshot(existing),
        },
        (entityId) => this.loadShiftMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`ShiftMaster deleted (soft): id ${id}`);
      } else {
        logger.info(`ShiftMaster delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting shift_master with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: ShiftMasterQueryOptions = {}): Promise<{
    data: ShiftMasterListResult['data'];
    pagination: ShiftMasterListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await shiftMasterRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active shift_masters:');
      throw error;
    }
  }

  async exportToExcel(options: ShiftMasterExportOptions = {}): Promise<ShiftMasterExportResult> {
    try {
      const filter: ShiftMasterListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await shiftMasterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        star_time: record.starTime,


        end_time: record.endTime,


        branch_id: record.branchId ?? "",


        status: record.status === ShiftMasterStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Shift_masters',
        columns: SHIFT_MASTER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`ShiftMaster export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('shift-masters-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting shift_masters to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<ShiftMaster | null> {
    try {
      const existing = await shiftMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toShiftMasterStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await shiftMasterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`ShiftMaster status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating shift_master status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return shiftMasterRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking shift_master name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(SHIFT_MASTER_IMPORT_COLUMNS, format, 'shift-masters');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, SHIFT_MASTER_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const name = String(row.name || '').trim();

        if (!name) {
          throw new Error('name is required');
        }


        const star_timeRaw = String(row.star_time || '').trim();
        const star_time = star_timeRaw === '' ? null : Number(star_timeRaw);
        if (star_timeRaw !== '' && Number.isNaN(star_time)) {
          throw new Error('star_time must be a number');
        }

        if (star_time === null) {
          throw new Error('star_time is required');
        }


        const end_timeRaw = String(row.end_time || '').trim();
        const end_time = end_timeRaw === '' ? null : Number(end_timeRaw);
        if (end_timeRaw !== '' && Number.isNaN(end_time)) {
          throw new Error('end_time must be a number');
        }

        if (end_time === null) {
          throw new Error('end_time is required');
        }


        const branch_idRaw = String(row.branch_id || '').trim();
        const branch_id = branch_idRaw === '' ? null : Number(branch_idRaw);
        if (branch_idRaw !== '' && Number.isNaN(branch_id)) {
          throw new Error('branch_id must be a number');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;


        const upsertKey = String(name).trim().toLowerCase();
        if (seen.has(upsertKey)) {
          throw new Error(`Duplicate name in file: ${name}`);
        }
        seen.add(upsertKey);


        const payload = {

          name,

          star_time,

          end_time,

          branch_id,

          status,
        };


        const existing = await shiftMasterRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`ShiftMaster not found for update: ${name}`);
        }
        if (mutation.kind === 'pending') {
          result.pending += 1;
        } else if (existing) {
          result.updated += 1;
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
      ApprovalEntityType.SHIFT_MASTER,
      'shift_master',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.SHIFT_MASTER,
      'shift_master',
      actor,
      reason
    );
  }
}

export default new ShiftMasterService();
