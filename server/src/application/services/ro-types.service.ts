import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { RoTypes, Prisma } from '@prisma/client';
import { RoTypesStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toRoTypesStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  RO_TYPES_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { RoTypesListFilter } from '@repositories/ro-types.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import roTypesRepository from '@repositories/ro-types.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const RO_TYPES_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface RoTypesQueryOptions {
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

type RoTypesCreatePayload = {

  name: string;

  status?: 'active' | 'inactive';
};

type RoTypesUpdatePayload = Partial<RoTypesCreatePayload>;

export interface RoTypesListResult {
  data: RoTypes[];
  pagination: PaginatedResult<RoTypes>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type RoTypesMutationResult = ApprovalMutationResult<RoTypes>;

export type RoTypesExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface RoTypesExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class RoTypesService {
  private normalizeStatus(status?: string): RoTypesStatus {
    return status?.toLowerCase() === 'inactive' ? RoTypesStatus.INACTIVE : RoTypesStatus.ACTIVE;
  }

  private buildCreatePayload(data: RoTypesCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: RoTypesUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private roTypesToSnapshot(record: RoTypes): Record<string, unknown> {
    return {

      name: record.name,

      status: record.status.toLowerCase(),
    };
  }

  private async loadRoTypes(entityId: number): Promise<RoTypes> {
    const record = await roTypesRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`RoTypes ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: RoTypesCreatePayload, actor: ApprovalActor): Promise<RoTypesMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.RO_TYPES,
          menuRoute: MenuRoute.RO_TYPES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadRoTypes(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`RoTypes created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`RoTypes create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating ro_types:');
      throw error;
    }
  }

  async findAll(options: RoTypesQueryOptions = {}): Promise<RoTypesListResult> {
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

      const { data, total } = await roTypesRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.RO_TYPES,
        MenuRoute.RO_TYPES,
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
      logger.error({ error }, 'Error fetching ro_types:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return roTypesRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching ro_types with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: RoTypesUpdatePayload,
    actor: ApprovalActor
  ): Promise<RoTypesMutationResult | null> {
    try {
      const existing = await roTypesRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.RO_TYPES,
          menuRoute: MenuRoute.RO_TYPES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.roTypesToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadRoTypes(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`RoTypes updated: id ${id}`);
      } else {
        logger.info(`RoTypes update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating ro_types with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<RoTypesMutationResult | null> {
    try {
      const existing = await roTypesRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('RoTypes is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.RO_TYPES,
          menuRoute: MenuRoute.RO_TYPES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.roTypesToSnapshot(existing),
        },
        (entityId) => this.loadRoTypes(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`RoTypes deleted (soft): id ${id}`);
      } else {
        logger.info(`RoTypes delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting ro_types with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: RoTypesQueryOptions = {}): Promise<{
    data: RoTypesListResult['data'];
    pagination: RoTypesListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await roTypesRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active ro_types:');
      throw error;
    }
  }

  async exportToExcel(options: RoTypesExportOptions = {}): Promise<RoTypesExportResult> {
    try {
      const filter: RoTypesListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await roTypesRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        status: record.status === RoTypesStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Ro_types',
        columns: RO_TYPES_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`RoTypes export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('ro-types-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting ro_types to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<RoTypes | null> {
    try {
      const existing = await roTypesRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toRoTypesStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await roTypesRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`RoTypes status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating ro_types status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return roTypesRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking ro_types name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(RO_TYPES_IMPORT_COLUMNS, format, 'ro-types');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, RO_TYPES_IMPORT_COLUMNS.map(({ key }) => key));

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


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;


        const upsertKey = String(name).trim().toLowerCase();
        if (seen.has(upsertKey)) {
          throw new Error(`Duplicate name in file: ${name}`);
        }
        seen.add(upsertKey);


        const payload = {

          name,

          status,
        };


        const existing = await roTypesRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`RoTypes not found for update: ${name}`);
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
      ApprovalEntityType.RO_TYPES,
      'ro_types',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.RO_TYPES,
      'ro_types',
      actor,
      reason
    );
  }
}

export default new RoTypesService();
