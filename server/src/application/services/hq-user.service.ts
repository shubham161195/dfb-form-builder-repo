
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { HqUser, Prisma } from '@prisma/client';
import { HqUserStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toHqUserStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  HQ_USER_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { HqUserListFilter } from '@repositories/hq-user.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import hqUserRepository from '@repositories/hq-user.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const HQ_USER_IMPORT_COLUMNS = [

  { key: 'full_name', sample: 'Sample' },

  { key: 'email', sample: 'sample@example.com' },

  { key: 'phone', sample: 'Sample' },

  { key: 'role_name', sample: 'Sample' },

  { key: 'region', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'audit_notes', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface HqUserQueryOptions {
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

type HqUserCreatePayload = {

  full_name: string;

  email: string;

  phone: string;

  role_name: string;

  region: string;

  store_name: string;

  audit_notes: string;

  status?: 'active' | 'inactive';
};

type HqUserUpdatePayload = Partial<HqUserCreatePayload>;

export interface HqUserListResult {
  data: HqUser[];
  pagination: PaginatedResult<HqUser>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type HqUserMutationResult = ApprovalMutationResult<HqUser>;

export type HqUserExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface HqUserExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class HqUserService {
  private normalizeStatus(status?: string): HqUserStatus {
    return status?.toLowerCase() === 'inactive' ? HqUserStatus.INACTIVE : HqUserStatus.ACTIVE;
  }

  private buildCreatePayload(data: HqUserCreatePayload): Record<string, unknown> {
    return {

      fullName: data.full_name,

      email: data.email,

      phone: data.phone,

      roleName: data.role_name,

      region: data.region,

      storeName: data.store_name,

      auditNotes: data.audit_notes,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: HqUserUpdatePayload): Record<string, unknown> {
    return {

      fullName: data.full_name !== undefined
        ? data.full_name
        : undefined,

      email: data.email !== undefined
        ? data.email
        : undefined,

      phone: data.phone !== undefined
        ? data.phone
        : undefined,

      roleName: data.role_name !== undefined
        ? data.role_name
        : undefined,

      region: data.region !== undefined
        ? data.region
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      auditNotes: data.audit_notes !== undefined
        ? data.audit_notes
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private hqUserToSnapshot(record: HqUser): Record<string, unknown> {
    return {

      fullName: record.fullName,

      email: record.email,

      phone: record.phone,

      roleName: record.roleName,

      region: record.region,

      storeName: record.storeName,

      auditNotes: record.auditNotes,

      status: record.status.toLowerCase(),
    };
  }

  private async loadHqUser(entityId: number): Promise<HqUser> {
    const record = await hqUserRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`HqUser ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: HqUserCreatePayload, actor: ApprovalActor): Promise<HqUserMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.HQ_USER,
          menuRoute: MenuRoute.HQ_USERS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadHqUser(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`HqUser created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`HqUser create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating hqUser:');
      throw error;
    }
  }

  async findAll(options: HqUserQueryOptions = {}): Promise<HqUserListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'full_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await hqUserRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.HQ_USER,
        MenuRoute.HQ_USERS,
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
      logger.error({ error }, 'Error fetching hqUsers:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return hqUserRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching hqUser with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: HqUserUpdatePayload,
    actor: ApprovalActor
  ): Promise<HqUserMutationResult | null> {
    try {
      const existing = await hqUserRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.HQ_USER,
          menuRoute: MenuRoute.HQ_USERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.hqUserToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadHqUser(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`HqUser updated: id ${id}`);
      } else {
        logger.info(`HqUser update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating hqUser with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<HqUserMutationResult | null> {
    try {
      const existing = await hqUserRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('HqUser is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.HQ_USER,
          menuRoute: MenuRoute.HQ_USERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.hqUserToSnapshot(existing),
        },
        (entityId) => this.loadHqUser(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`HqUser deleted (soft): id ${id}`);
      } else {
        logger.info(`HqUser delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting hqUser with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: HqUserQueryOptions = {}): Promise<{
    data: HqUser[];
    pagination: HqUserListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'full_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await hqUserRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active hqUsers:');
      throw error;
    }
  }

  async exportToExcel(options: HqUserExportOptions = {}): Promise<HqUserExportResult> {
    try {
      const filter: HqUserListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await hqUserRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        full_name: record.fullName,


        email: record.email,


        phone: record.phone,


        role_name: record.roleName,


        region: record.region,


        store_name: record.storeName,


        audit_notes: record.auditNotes,


        status: record.status === HqUserStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'HqUsers',
        columns: HQ_USER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`HqUser export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('hq-users-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting hqUsers to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<HqUser | null> {
    try {
      const existing = await hqUserRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toHqUserStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await hqUserRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`HqUser status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating hqUser status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(HQ_USER_IMPORT_COLUMNS, format, 'hq-users');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, HQ_USER_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const full_name = String(row.full_name || '').trim();

        if (!full_name) {
          throw new Error('full_name is required');
        }


        const email = String(row.email || '').trim();

        if (!email) {
          throw new Error('email is required');
        }


        const phone = String(row.phone || '').trim();

        if (!phone) {
          throw new Error('phone is required');
        }


        const role_name = String(row.role_name || '').trim();

        if (!role_name) {
          throw new Error('role_name is required');
        }


        const region = String(row.region || '').trim();

        if (!region) {
          throw new Error('region is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const audit_notes = String(row.audit_notes || '').trim();

        if (!audit_notes) {
          throw new Error('audit_notes is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          full_name,

          email,

          phone,

          role_name,

          region,

          store_name,

          audit_notes,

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
      ApprovalEntityType.HQ_USER,
      'hqUser',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.HQ_USER,
      'hqUser',
      actor,
      reason
    );
  }
}

export default new HqUserService();
