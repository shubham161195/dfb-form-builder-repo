import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { CityMaster, Prisma } from '@prisma/client';
import { CityStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toCityStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  CITY_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { CityListFilter } from '@repositories/city-master.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import cityMasterRepository from '@repositories/city-master.repository';
import districtMasterRepository from '@repositories/district-master.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const CITY_IMPORT_COLUMNS = [
  { key: 'name', sample: 'Pune' },
  { key: 'district_name', sample: 'Pune' },
  { key: 'status', sample: 'active' },
];

interface CityMasterQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive';
  districtId?: number;

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type CityMasterCreatePayload = {

  name: string;

  district_id?: number | null;

  status?: 'active' | 'inactive';
};

type CityMasterUpdatePayload = Partial<CityMasterCreatePayload>;

export interface CityListResult {
  data: CityMaster[];
  pagination: PaginatedResult<CityMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type CityMutationResult = ApprovalMutationResult<CityMaster>;

export type CityExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface CityExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


/**
 * City Service
 * Business logic for city CRUD, export, import, and approval workflows
 */
class CityMasterService {
  private normalizeStatus(status?: string): CityStatus {
    return status?.toLowerCase() === 'inactive' ? CityStatus.INACTIVE : CityStatus.ACTIVE;
  }

  private buildCreatePayload(data: CityMasterCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      districtId: data.district_id ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: CityMasterUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      districtId: data.district_id !== undefined
        ? data.district_id
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private cityToSnapshot(record: CityMaster): Record<string, unknown> {
    return {

      name: record.name,

      districtId: record.districtId,

      status: record.status.toLowerCase(),
    };
  }

  private async loadCity(entityId: number): Promise<CityMaster> {
    const record = await cityMasterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`City ${entityId} not found after approval`);
    }
    return record;
  }


  /**
   * Method to create a new city and submit it through the approval workflow.
   *
   * @param data
   * @param actor
   *
   * @returns applied city record or pending approval result
   */
  async create(data: CityMasterCreatePayload, actor: ApprovalActor): Promise<CityMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.CITY,
          menuRoute: MenuRoute.CITIES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadCity(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`City created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`City create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating city:');
      throw error;
    }
  }

  /**
   * Method to retrieve paginated cities with optional filters and pending approval data.
   *
   * @param options
   *
   * @returns paginated city list with approval metadata
   */
  async findAll(options: CityMasterQueryOptions = {}): Promise<CityListResult> {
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

      const { data, total } = await cityMasterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.CITY,
        MenuRoute.CITIES,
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
      logger.error({ error }, 'Error fetching cities:');
      throw error;
    }
  }

  /**
   * Method to retrieve a city by ID.
   *
   * @param id
   *
   * @returns city record or null when not found
   */
  async findById(id: number) {
    try {

      return cityMasterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching city with id ${id}:`);
      throw error;
    }
  }


  /**
   * Method to update an existing city through the approval workflow.
   *
   * @param id
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async update(
    id: number,
    data: CityMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<CityMutationResult | null> {
    try {
      const existing = await cityMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.CITY,
          menuRoute: MenuRoute.CITIES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.cityToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadCity(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`City updated: id ${id}`);
      } else {
        logger.info(`City update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating city with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to soft-delete a city through the approval workflow.
   *
   * @param id
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async delete(id: number, actor: ApprovalActor): Promise<CityMutationResult | null> {
    try {
      const existing = await cityMasterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('City is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.CITY,
          menuRoute: MenuRoute.CITIES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.cityToSnapshot(existing),
        },
        (entityId) => this.loadCity(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`City deleted (soft): id ${id}`);
      } else {
        logger.info(`City delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting city with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all active cities.
   *
   * @returns list of active city records
   */
  async findAllActive(options: CityMasterQueryOptions = {}): Promise<{
    data: CityListResult['data'];
    pagination: CityListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        districtId,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await cityMasterRepository.findActive(page, limit, {
        search,
        districtId,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active cities:');
      throw error;
    }
  }

  /**
   * Method to export filtered cities to an Excel buffer.
   *
   * @param options
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(options: CityExportOptions = {}): Promise<CityExportResult> {
    try {
      const filter: CityListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await cityMasterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        district_id: record.districtId ?? "",


        status: record.status === CityStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Cities',
        columns: CITY_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`City export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('cities-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting cities to Excel:');
      throw error;
    }
  }

  /**
   * Method to update a city's operational status directly.
   *
   * @param id
   * @param status
   * @param userId
   *
   * @returns updated city record or null when not found
   */
  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<CityMaster | null> {
    try {
      const existing = await cityMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toCityStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await cityMasterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`City status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating city status with id ${id}:`);
      throw error;
    }
  }




  /**
   * Method to check whether a city name already exists.
   *
   * @param name
   * @param excludeId
   *
   * @returns true when the name is already in use
   */
  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return cityMasterRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking city name ${name}:`);
      throw error;
    }
  }

  /**
   * Method to build a CSV or Excel import template for cities.
   *
   * @param format
   *
   * @returns template buffer with content type and filename
   */
  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(CITY_IMPORT_COLUMNS, format, 'cities');
  }

  /**
   * Method to import cities from a CSV or Excel file.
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
    assertImportHeaders(rows, CITY_IMPORT_COLUMNS.map(({ key }) => key));
    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      try {
        const name = String(rows[index].name || '').trim();
        const districtName = String(rows[index].district_name || '').trim();
        const status = String(rows[index].status || 'active').trim().toLowerCase() === 'inactive'
          ? 'inactive' as const
          : 'active' as const;
        if (!name) throw new Error('name is required');
        if (!districtName) throw new Error('district_name is required');
        const districts = await districtMasterRepository.findByName(districtName);
        if (districts.length === 0) throw new Error(`District not found: ${districtName}`);
        if (districts.length > 1) {
          throw new Error(`District name is ambiguous: ${districtName} (${districts.length} matches)`);
        }
        const key = `${name.toLowerCase()}|${districtName.toLowerCase()}`;
        if (seen.has(key)) throw new Error(`Duplicate city in file: ${name}, ${districtName}`);
        seen.add(key);
        const payload = { name, district_id: districts[0].id, status };
        const existing = await cityMasterRepository.findByNameAndDistrictId(name, districts[0].id);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) throw new Error(`City not found for update: ${name}`);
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
   * Method to approve a pending city approval request.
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
      ApprovalEntityType.CITY,
      'city',
      actor,
      comment
    );

    return request;
  }

  /**
   * Method to reject a pending city approval request.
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
      ApprovalEntityType.CITY,
      'city',
      actor,
      reason
    );
  }
}

export default new CityMasterService();
