import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { RoOwnershipType, Prisma } from '@prisma/client';
import { RoOwnershipTypeStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toRoOwnershipTypeStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  RO_OWNERSHIP_TYPE_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { RoOwnershipTypeListFilter } from '@repositories/ro-ownership-type.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import roOwnershipTypeRepository from '@repositories/ro-ownership-type.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const RO_OWNERSHIP_TYPE_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface RoOwnershipTypeQueryOptions {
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

type RoOwnershipTypeCreatePayload = {

  name: string;

  status?: 'active' | 'inactive';
};

type RoOwnershipTypeUpdatePayload = Partial<RoOwnershipTypeCreatePayload>;

export interface RoOwnershipTypeListResult {
  data: RoOwnershipType[];
  pagination: PaginatedResult<RoOwnershipType>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type RoOwnershipTypeMutationResult = ApprovalMutationResult<RoOwnershipType>;

export type RoOwnershipTypeExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface RoOwnershipTypeExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class RoOwnershipTypeService {
  private normalizeStatus(status?: string): RoOwnershipTypeStatus {
    return status?.toLowerCase() === 'inactive' ? RoOwnershipTypeStatus.INACTIVE : RoOwnershipTypeStatus.ACTIVE;
  }

  private buildCreatePayload(data: RoOwnershipTypeCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: RoOwnershipTypeUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private roOwnershipTypeToSnapshot(record: RoOwnershipType): Record<string, unknown> {
    return {

      name: record.name,

      status: record.status.toLowerCase(),
    };
  }

  private async loadRoOwnershipType(entityId: number): Promise<RoOwnershipType> {
    const record = await roOwnershipTypeRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`RoOwnershipType ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: RoOwnershipTypeCreatePayload, actor: ApprovalActor): Promise<RoOwnershipTypeMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.RO_OWNERSHIP_TYPE,
          menuRoute: MenuRoute.RO_OWNERSHIP_TYPES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadRoOwnershipType(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`RoOwnershipType created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`RoOwnershipType create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating ro_ownership-type:');
      throw error;
    }
  }

  async findAll(options: RoOwnershipTypeQueryOptions = {}): Promise<RoOwnershipTypeListResult> {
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

      const { data, total } = await roOwnershipTypeRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.RO_OWNERSHIP_TYPE,
        MenuRoute.RO_OWNERSHIP_TYPES,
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
      logger.error({ error }, 'Error fetching ro_ownership-types:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return roOwnershipTypeRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching ro_ownership-type with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: RoOwnershipTypeUpdatePayload,
    actor: ApprovalActor
  ): Promise<RoOwnershipTypeMutationResult | null> {
    try {
      const existing = await roOwnershipTypeRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.RO_OWNERSHIP_TYPE,
          menuRoute: MenuRoute.RO_OWNERSHIP_TYPES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.roOwnershipTypeToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadRoOwnershipType(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`RoOwnershipType updated: id ${id}`);
      } else {
        logger.info(`RoOwnershipType update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating ro_ownership-type with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<RoOwnershipTypeMutationResult | null> {
    try {
      const existing = await roOwnershipTypeRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('RoOwnershipType is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.RO_OWNERSHIP_TYPE,
          menuRoute: MenuRoute.RO_OWNERSHIP_TYPES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.roOwnershipTypeToSnapshot(existing),
        },
        (entityId) => this.loadRoOwnershipType(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`RoOwnershipType deleted (soft): id ${id}`);
      } else {
        logger.info(`RoOwnershipType delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting ro_ownership-type with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: RoOwnershipTypeQueryOptions = {}): Promise<{
    data: RoOwnershipTypeListResult['data'];
    pagination: RoOwnershipTypeListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await roOwnershipTypeRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active ro_ownership-types:');
      throw error;
    }
  }

  async exportToExcel(options: RoOwnershipTypeExportOptions = {}): Promise<RoOwnershipTypeExportResult> {
    try {
      const filter: RoOwnershipTypeListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await roOwnershipTypeRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        status: record.status === RoOwnershipTypeStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Ro_ownership-types',
        columns: RO_OWNERSHIP_TYPE_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`RoOwnershipType export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('ro-ownership-types-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting ro_ownership-types to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<RoOwnershipType | null> {
    try {
      const existing = await roOwnershipTypeRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toRoOwnershipTypeStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await roOwnershipTypeRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`RoOwnershipType status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating ro_ownership-type status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return roOwnershipTypeRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking ro_ownership-type name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(RO_OWNERSHIP_TYPE_IMPORT_COLUMNS, format, 'ro-ownership-types');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, RO_OWNERSHIP_TYPE_IMPORT_COLUMNS.map(({ key }) => key));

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


        const existing = await roOwnershipTypeRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`RoOwnershipType not found for update: ${name}`);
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
      ApprovalEntityType.RO_OWNERSHIP_TYPE,
      'ro_ownership-type',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.RO_OWNERSHIP_TYPE,
      'ro_ownership-type',
      actor,
      reason
    );
  }
}

export default new RoOwnershipTypeService();
