import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { StateMaster, Prisma } from '@prisma/client';
import { StateStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toStateStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  STATE_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { StateListFilter } from '@repositories/state-master.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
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

export const STATE_IMPORT_COLUMNS = [
  { key: 'state_name', sample: 'Maharashtra' },
  { key: 'state_code', sample: 'MH' },
  { key: 'gst_state_code', sample: '27' },
  { key: 'status', sample: 'active' },
];
interface StateMasterQueryOptions {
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

type StateMasterCreatePayload = {

  state_name: string;

  state_code: string;

  gst_state_code: string;

  status?: 'active' | 'inactive';
};

type StateMasterUpdatePayload = Partial<StateMasterCreatePayload>;

export interface StateListResult {
  data: StateMaster[];
  pagination: PaginatedResult<StateMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type StateMutationResult = ApprovalMutationResult<StateMaster>;

export type StateExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface StateExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


/**
 * State Service
 * Business logic for state CRUD, export, import, and approval workflows
 */
class StateMasterService {
  private normalizeStatus(status?: string): StateStatus {
    return status?.toLowerCase() === 'inactive' ? StateStatus.INACTIVE : StateStatus.ACTIVE;
  }

  private buildCreatePayload(data: StateMasterCreatePayload): Record<string, unknown> {
    return {

      stateName: data.state_name,

      stateCode: data.state_code.toUpperCase(),

      gstStateCode: data.gst_state_code.toUpperCase(),

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: StateMasterUpdatePayload): Record<string, unknown> {
    return {

      stateName: data.state_name !== undefined
        ? data.state_name
        : undefined,

      stateCode: data.state_code !== undefined
        ? data.state_code.toUpperCase()
        : undefined,

      gstStateCode: data.gst_state_code !== undefined
        ? data.gst_state_code.toUpperCase()
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private stateToSnapshot(record: StateMaster): Record<string, unknown> {
    return {

      stateName: record.stateName,

      stateCode: record.stateCode,

      gstStateCode: record.gstStateCode,

      status: record.status.toLowerCase(),
    };
  }

  private async loadState(entityId: number): Promise<StateMaster> {
    const record = await stateMasterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`State ${entityId} not found after approval`);
    }
    return record;
  }


  /**
   * Method to create a new state and submit it through the approval workflow.
   *
   * @param data
   * @param actor
   *
   * @returns applied state record or pending approval result
   */
  async create(data: StateMasterCreatePayload, actor: ApprovalActor): Promise<StateMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.STATE,
          menuRoute: MenuRoute.STATES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadState(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`State created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`State create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating state:');
      throw error;
    }
  }

  /**
   * Method to retrieve paginated states with optional filters and pending approval data.
   *
   * @param options
   *
   * @returns paginated state list with approval metadata
   */
  async findAll(options: StateMasterQueryOptions = {}): Promise<StateListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'state_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await stateMasterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.STATE,
        MenuRoute.STATES,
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
      logger.error({ error }, 'Error fetching states:');
      throw error;
    }
  }

  /**
   * Method to retrieve a state by ID.
   *
   * @param id
   *
   * @returns state record or null when not found
   */
  async findById(id: number) {
    try {

      return stateMasterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching state with id ${id}:`);
      throw error;
    }
  }


  /**
   * Method to update an existing state through the approval workflow.
   *
   * @param id
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async update(
    id: number,
    data: StateMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<StateMutationResult | null> {
    try {
      const existing = await stateMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.STATE,
          menuRoute: MenuRoute.STATES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.stateToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadState(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`State updated: id ${id}`);
      } else {
        logger.info(`State update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating state with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to soft-delete a state through the approval workflow.
   *
   * @param id
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async delete(id: number, actor: ApprovalActor): Promise<StateMutationResult | null> {
    try {
      const existing = await stateMasterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('State is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.STATE,
          menuRoute: MenuRoute.STATES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.stateToSnapshot(existing),
        },
        (entityId) => this.loadState(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`State deleted (soft): id ${id}`);
      } else {
        logger.info(`State delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting state with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all active states.
   *
   * @returns list of active state records
   */
  async findAllActive(options: StateMasterQueryOptions = {}): Promise<{
    data: StateListResult['data'];
    pagination: StateListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'stateName',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await stateMasterRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active states:');
      throw error;
    }
  }

  /**
   * Method to export filtered states to an Excel buffer.
   *
   * @param options
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(options: StateExportOptions = {}): Promise<StateExportResult> {
    try {
      const filter: StateListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await stateMasterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        state_name: record.stateName,


        state_code: record.stateCode,


        gst_state_code: record.gstStateCode,


        status: record.status === StateStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'States',
        columns: STATE_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`State export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('states-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting states to Excel:');
      throw error;
    }
  }

  /**
   * Method to update a state's operational status directly.
   *
   * @param id
   * @param status
   * @param userId
   *
   * @returns updated state record or null when not found
   */
  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<StateMaster | null> {
    try {
      const existing = await stateMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toStateStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await stateMasterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`State status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating state status with id ${id}:`);
      throw error;
    }
  }


  /**
   * Method to check whether a state code already exists.
   *
   * @param code
   * @param excludeId
   *
   * @returns true when the code is already in use
   */
  async isCodeExists(code: string, excludeId?: number): Promise<boolean> {
    try {
      return stateMasterRepository.codeExists(code.toUpperCase(), excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking state code ${code}:`);
      throw error;
    }
  }

  /**
   * Method to build a CSV or Excel import template for states.
   *
   * @param format
   *
   * @returns template buffer with content type and filename
   */
  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(STATE_IMPORT_COLUMNS, format, 'states');
  }

  /**
   * Method to import states from a CSV or Excel file.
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
    assertImportHeaders(
      rows,
      STATE_IMPORT_COLUMNS.map((column) => column.key)
    );

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const rowNum = i + 1;
      try {
        const stateName = String(rows[i].state_name || '').trim();
        const stateCode = String(rows[i].state_code || '').trim().toUpperCase();
        const gstStateCode = String(rows[i].gst_state_code || '').trim().toUpperCase();
        const statusRaw = String(rows[i].status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' : 'active';

        if (!stateName) {
          throw new Error('state_name is required');
        }
        if (!stateCode) {
          throw new Error('state_code is required');
        }
        if (!gstStateCode) {
          throw new Error('gst_state_code is required');
        }
        if (seen.has(stateCode)) {
          throw new Error(`Duplicate state_code in file: ${stateCode}`);
        }
        seen.add(stateCode);

        const payload = {
          state_name: stateName,
          state_code: stateCode,
          gst_state_code: gstStateCode,
          status: status as 'active' | 'inactive',
        };

        const existing = await stateMasterRepository.findByStateCode(stateCode);
        if (!existing) {
          const mutation = await this.create(payload, actor);
          if (mutation.kind === 'pending') {
            result.pending += 1;
          } else {
            result.created += 1;
          }
        } else {
          const mutation = await this.update(existing.id, payload, actor);
          if (!mutation) {
            throw new Error(`State not found for update: ${stateCode}`);
          }
          if (mutation.kind === 'pending') {
            result.pending += 1;
          } else {
            result.updated += 1;
          }
        }
      } catch (error) {
        result.failed += 1;
        result.errors.push({ row: rowNum, message: getErrorMessage(error) || 'Import row failed' });
      }
    }

    return result;
  }

  /**
   * Method to approve a pending state approval request.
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
      ApprovalEntityType.STATE,
      'state',
      actor,
      comment
    );

    return request;
  }

  /**
   * Method to reject a pending state approval request.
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
      ApprovalEntityType.STATE,
      'state',
      actor,
      reason
    );
  }
}

export default new StateMasterService();
