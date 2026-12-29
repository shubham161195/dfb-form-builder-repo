import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { DistrictMaster, Prisma } from '@prisma/client';
import { DistrictStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toDistrictStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  DISTRICT_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { DistrictListFilter } from '@repositories/district-master.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import districtMasterRepository from '@repositories/district-master.repository';
import stateMasterRepository from '@repositories/state-master.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const DISTRICT_IMPORT_COLUMNS = [
  { key: 'district_name', sample: 'Pune' },
  { key: 'state_code', sample: 'MH' },
  { key: 'status', sample: 'active' },
];

interface DistrictMasterQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive';
  stateId?: number;

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type DistrictMasterCreatePayload = {

  district_name: string;

  state_id?: number | null;

  status?: 'active' | 'inactive';
};

type DistrictMasterUpdatePayload = Partial<DistrictMasterCreatePayload>;

export interface DistrictListResult {
  data: DistrictMaster[];
  pagination: PaginatedResult<DistrictMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type DistrictMutationResult = ApprovalMutationResult<DistrictMaster>;

export type DistrictExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface DistrictExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


/**
 * District Service
 * Business logic for district CRUD, export, import, and approval workflows
 */
class DistrictMasterService {
  private normalizeStatus(status?: string): DistrictStatus {
    return status?.toLowerCase() === 'inactive' ? DistrictStatus.INACTIVE : DistrictStatus.ACTIVE;
  }

  private buildCreatePayload(data: DistrictMasterCreatePayload): Record<string, unknown> {
    return {

      districtName: data.district_name,

      stateId: data.state_id ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: DistrictMasterUpdatePayload): Record<string, unknown> {
    return {

      districtName: data.district_name !== undefined
        ? data.district_name
        : undefined,

      stateId: data.state_id !== undefined
        ? data.state_id
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private districtToSnapshot(record: DistrictMaster): Record<string, unknown> {
    return {

      districtName: record.districtName,

      stateId: record.stateId,

      status: record.status.toLowerCase(),
    };
  }

  private async loadDistrict(entityId: number): Promise<DistrictMaster> {
    const record = await districtMasterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`District ${entityId} not found after approval`);
    }
    return record;
  }


  /**
   * Method to create a new district and submit it through the approval workflow.
   *
   * @param data
   * @param actor
   *
   * @returns applied district record or pending approval result
   */
  async create(data: DistrictMasterCreatePayload, actor: ApprovalActor): Promise<DistrictMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.DISTRICT,
          menuRoute: MenuRoute.DISTRICTS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadDistrict(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`District created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`District create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating district:');
      throw error;
    }
  }

  /**
   * Method to retrieve paginated districts with optional filters and pending approval data.
   *
   * @param options
   *
   * @returns paginated district list with approval metadata
   */
  async findAll(options: DistrictMasterQueryOptions = {}): Promise<DistrictListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'district_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await districtMasterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.DISTRICT,
        MenuRoute.DISTRICTS,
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
      logger.error({ error }, 'Error fetching districts:');
      throw error;
    }
  }

  /**
   * Method to retrieve a district by ID.
   *
   * @param id
   *
   * @returns district record or null when not found
   */
  async findById(id: number) {
    try {

      return districtMasterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching district with id ${id}:`);
      throw error;
    }
  }


  /**
   * Method to update an existing district through the approval workflow.
   *
   * @param id
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async update(
    id: number,
    data: DistrictMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<DistrictMutationResult | null> {
    try {
      const existing = await districtMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.DISTRICT,
          menuRoute: MenuRoute.DISTRICTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.districtToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadDistrict(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`District updated: id ${id}`);
      } else {
        logger.info(`District update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating district with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to soft-delete a district through the approval workflow.
   *
   * @param id
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async delete(id: number, actor: ApprovalActor): Promise<DistrictMutationResult | null> {
    try {
      const existing = await districtMasterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('District is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.DISTRICT,
          menuRoute: MenuRoute.DISTRICTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.districtToSnapshot(existing),
        },
        (entityId) => this.loadDistrict(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`District deleted (soft): id ${id}`);
      } else {
        logger.info(`District delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting district with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all active districts.
   *
   * @returns list of active district records
   */
  async findAllActive(options: DistrictMasterQueryOptions = {}): Promise<{
    data: DistrictListResult['data'];
    pagination: DistrictListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        stateId,
        sortBy = 'districtName',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await districtMasterRepository.findActive(page, limit, {
        search,
        stateId,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active districts:');
      throw error;
    }
  }

  /**
   * Method to export filtered districts to an Excel buffer.
   *
   * @param options
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(options: DistrictExportOptions = {}): Promise<DistrictExportResult> {
    try {
      const filter: DistrictListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await districtMasterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        district_name: record.districtName,


        state_id: record.stateId ?? "",


        status: record.status === DistrictStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Districts',
        columns: DISTRICT_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`District export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('districts-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting districts to Excel:');
      throw error;
    }
  }

  /**
   * Method to update a district's operational status directly.
   *
   * @param id
   * @param status
   * @param userId
   *
   * @returns updated district record or null when not found
   */
  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<DistrictMaster | null> {
    try {
      const existing = await districtMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toDistrictStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await districtMasterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`District status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating district status with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to build a CSV or Excel import template for districts.
   *
   * @param format
   *
   * @returns template buffer with content type and filename
   */
  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(DISTRICT_IMPORT_COLUMNS, format, 'districts');
  }

  /**
   * Method to import districts from a CSV or Excel file.
   *
   * @param buffer
   * @param filename
   * @param actor
   *
   * @returns import summary with created, updated, pending, and failed counts
   */
  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, DISTRICT_IMPORT_COLUMNS.map(({ key }) => key));
    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      try {
        const districtName = String(rows[index].district_name || '').trim();
        const stateCode = String(rows[index].state_code || '').trim().toUpperCase();
        const status = String(rows[index].status || 'active').trim().toLowerCase() === 'inactive'
          ? 'inactive' as const
          : 'active' as const;
        if (!districtName) throw new Error('district_name is required');
        if (!stateCode) throw new Error('state_code is required');
        const key = `${districtName.toLowerCase()}|${stateCode}`;
        if (seen.has(key)) throw new Error(`Duplicate district in file: ${districtName}, ${stateCode}`);
        seen.add(key);
        const state = await stateMasterRepository.findByStateCode(stateCode);
        if (!state) throw new Error(`State not found for state_code: ${stateCode}`);
        const payload = { district_name: districtName, state_id: state.id, status };
        const existing = await districtMasterRepository.findByNameAndStateId(districtName, state.id);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) throw new Error(`District not found for update: ${districtName}`);
        if (mutation.kind === 'pending') result.pending++;
        else if (existing) result.updated++;
        else result.created++;
      } catch (error) {
        result.failed++;
        result.errors.push({ row: index + 1, message: getErrorMessage(error) || 'Import row failed' });
      }
    }
    return result;
  }


  /**
   * Method to approve a pending district approval request.
   *
   * @param requestId
   * @param actor
   * @param comment
   *
   * @returns approved approval request record
   */
  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const request = await approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.DISTRICT,
      'district',
      actor,
      comment
    );

    return request;
  }

  /**
   * Method to reject a pending district approval request.
   *
   * @param requestId
   * @param actor
   * @param reason
   *
   * @returns rejected approval request record
   */
  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.DISTRICT,
      'district',
      actor,
      reason
    );
  }
}

export default new DistrictMasterService();
