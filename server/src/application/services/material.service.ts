import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { Material, Prisma } from '@prisma/client';
import { MaterialStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toMaterialStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  MATERIAL_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { MaterialListFilter } from '@repositories/material.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import materialRepository from '@repositories/material.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const MATERIAL_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'image_id', sample: '1' },

  { key: 'status', sample: 'active' },
];

interface MaterialQueryOptions {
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

type MaterialCreatePayload = {

  name: string;

  image_id?: number | null;

  status?: 'active' | 'inactive';
};

type MaterialUpdatePayload = Partial<MaterialCreatePayload>;

export interface MaterialListResult {
  data: Material[];
  pagination: PaginatedResult<Material>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type MaterialMutationResult = ApprovalMutationResult<Material>;

export type MaterialExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface MaterialExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class MaterialService {
  private normalizeStatus(status?: string): MaterialStatus {
    return status?.toLowerCase() === 'inactive' ? MaterialStatus.INACTIVE : MaterialStatus.ACTIVE;
  }

  private buildCreatePayload(data: MaterialCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      imageId: data.image_id ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: MaterialUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      imageId: data.image_id !== undefined
        ? data.image_id
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private materialToSnapshot(record: Material): Record<string, unknown> {
    return {

      name: record.name,

      imageId: record.imageId,

      status: record.status.toLowerCase(),
    };
  }

  private async loadMaterial(entityId: number): Promise<Material> {
    const record = await materialRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`Material ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: MaterialCreatePayload, actor: ApprovalActor): Promise<MaterialMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.MATERIAL,
          menuRoute: MenuRoute.MATERIALS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadMaterial(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`Material created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`Material create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating material:');
      throw error;
    }
  }

  async findAll(options: MaterialQueryOptions = {}): Promise<MaterialListResult> {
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

      const { data, total } = await materialRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.MATERIAL,
        MenuRoute.MATERIALS,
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
      logger.error({ error }, 'Error fetching materials:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return materialRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching material with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: MaterialUpdatePayload,
    actor: ApprovalActor
  ): Promise<MaterialMutationResult | null> {
    try {
      const existing = await materialRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.MATERIAL,
          menuRoute: MenuRoute.MATERIALS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.materialToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadMaterial(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`Material updated: id ${id}`);
      } else {
        logger.info(`Material update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating material with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<MaterialMutationResult | null> {
    try {
      const existing = await materialRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('Material is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.MATERIAL,
          menuRoute: MenuRoute.MATERIALS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.materialToSnapshot(existing),
        },
        (entityId) => this.loadMaterial(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`Material deleted (soft): id ${id}`);
      } else {
        logger.info(`Material delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting material with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: MaterialQueryOptions = {}): Promise<{
    data: MaterialListResult['data'];
    pagination: MaterialListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await materialRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active materials:');
      throw error;
    }
  }

  async exportToExcel(options: MaterialExportOptions = {}): Promise<MaterialExportResult> {
    try {
      const filter: MaterialListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await materialRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        image_id: record.imageId ?? "",


        status: record.status === MaterialStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Materials',
        columns: MATERIAL_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`Material export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('materials-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting materials to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<Material | null> {
    try {
      const existing = await materialRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toMaterialStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await materialRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`Material status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating material status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return materialRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking material name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(MATERIAL_IMPORT_COLUMNS, format, 'materials');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, MATERIAL_IMPORT_COLUMNS.map(({ key }) => key));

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


        const image_idRaw = String(row.image_id || '').trim();
        const image_id = image_idRaw === '' ? null : Number(image_idRaw);
        if (image_idRaw !== '' && Number.isNaN(image_id)) {
          throw new Error('image_id must be a number');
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

          image_id,

          status,
        };


        const existing = await materialRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`Material not found for update: ${name}`);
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
      ApprovalEntityType.MATERIAL,
      'material',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.MATERIAL,
      'material',
      actor,
      reason
    );
  }
}

export default new MaterialService();
