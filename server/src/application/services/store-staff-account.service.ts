
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { StoreStaffAccount, Prisma } from '@prisma/client';
import { StoreStaffAccountStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toStoreStaffAccountStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  STORE_STAFF_ACCOUNT_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { StoreStaffAccountListFilter } from '@repositories/store-staff-account.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import storeStaffAccountRepository from '@repositories/store-staff-account.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const STORE_STAFF_ACCOUNT_IMPORT_COLUMNS = [

  { key: 'staff_name', sample: 'Sample' },

  { key: 'user_id', sample: 'Sample' },

  { key: 'role_name', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'phone', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface StoreStaffAccountQueryOptions {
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

type StoreStaffAccountCreatePayload = {

  staff_name: string;

  user_id: string;

  role_name: string;

  store_name: string;

  phone: string;

  status?: 'active' | 'inactive';
};

type StoreStaffAccountUpdatePayload = Partial<StoreStaffAccountCreatePayload>;

export interface StoreStaffAccountListResult {
  data: StoreStaffAccount[];
  pagination: PaginatedResult<StoreStaffAccount>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type StoreStaffAccountMutationResult = ApprovalMutationResult<StoreStaffAccount>;

export type StoreStaffAccountExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface StoreStaffAccountExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class StoreStaffAccountService {
  private normalizeStatus(status?: string): StoreStaffAccountStatus {
    return status?.toLowerCase() === 'inactive' ? StoreStaffAccountStatus.INACTIVE : StoreStaffAccountStatus.ACTIVE;
  }

  private buildCreatePayload(data: StoreStaffAccountCreatePayload): Record<string, unknown> {
    return {

      staffName: data.staff_name,

      userId: data.user_id,

      roleName: data.role_name,

      storeName: data.store_name,

      phone: data.phone,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: StoreStaffAccountUpdatePayload): Record<string, unknown> {
    return {

      staffName: data.staff_name !== undefined
        ? data.staff_name
        : undefined,

      userId: data.user_id !== undefined
        ? data.user_id
        : undefined,

      roleName: data.role_name !== undefined
        ? data.role_name
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      phone: data.phone !== undefined
        ? data.phone
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private storeStaffAccountToSnapshot(record: StoreStaffAccount): Record<string, unknown> {
    return {

      staffName: record.staffName,

      userId: record.userId,

      roleName: record.roleName,

      storeName: record.storeName,

      phone: record.phone,

      status: record.status.toLowerCase(),
    };
  }

  private async loadStoreStaffAccount(entityId: number): Promise<StoreStaffAccount> {
    const record = await storeStaffAccountRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`StoreStaffAccount ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: StoreStaffAccountCreatePayload, actor: ApprovalActor): Promise<StoreStaffAccountMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.STORE_STAFF_ACCOUNT,
          menuRoute: MenuRoute.STORE_STAFF_ACCOUNTS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadStoreStaffAccount(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreStaffAccount created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`StoreStaffAccount create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating storeStaffAccount:');
      throw error;
    }
  }

  async findAll(options: StoreStaffAccountQueryOptions = {}): Promise<StoreStaffAccountListResult> {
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

      const { data, total } = await storeStaffAccountRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.STORE_STAFF_ACCOUNT,
        MenuRoute.STORE_STAFF_ACCOUNTS,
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
      logger.error({ error }, 'Error fetching storeStaffAccounts:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return storeStaffAccountRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching storeStaffAccount with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: StoreStaffAccountUpdatePayload,
    actor: ApprovalActor
  ): Promise<StoreStaffAccountMutationResult | null> {
    try {
      const existing = await storeStaffAccountRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.STORE_STAFF_ACCOUNT,
          menuRoute: MenuRoute.STORE_STAFF_ACCOUNTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeStaffAccountToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadStoreStaffAccount(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreStaffAccount updated: id ${id}`);
      } else {
        logger.info(`StoreStaffAccount update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating storeStaffAccount with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<StoreStaffAccountMutationResult | null> {
    try {
      const existing = await storeStaffAccountRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('StoreStaffAccount is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.STORE_STAFF_ACCOUNT,
          menuRoute: MenuRoute.STORE_STAFF_ACCOUNTS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeStaffAccountToSnapshot(existing),
        },
        (entityId) => this.loadStoreStaffAccount(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreStaffAccount deleted (soft): id ${id}`);
      } else {
        logger.info(`StoreStaffAccount delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting storeStaffAccount with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: StoreStaffAccountQueryOptions = {}): Promise<{
    data: StoreStaffAccount[];
    pagination: StoreStaffAccountListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'staff_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await storeStaffAccountRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active storeStaffAccounts:');
      throw error;
    }
  }

  async exportToExcel(options: StoreStaffAccountExportOptions = {}): Promise<StoreStaffAccountExportResult> {
    try {
      const filter: StoreStaffAccountListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await storeStaffAccountRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        staff_name: record.staffName,


        user_id: record.userId,


        role_name: record.roleName,


        store_name: record.storeName,


        phone: record.phone,


        status: record.status === StoreStaffAccountStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'StoreStaffAccounts',
        columns: STORE_STAFF_ACCOUNT_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`StoreStaffAccount export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('store-staff-accounts-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting storeStaffAccounts to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<StoreStaffAccount | null> {
    try {
      const existing = await storeStaffAccountRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toStoreStaffAccountStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await storeStaffAccountRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`StoreStaffAccount status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating storeStaffAccount status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(STORE_STAFF_ACCOUNT_IMPORT_COLUMNS, format, 'store-staff-accounts');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, STORE_STAFF_ACCOUNT_IMPORT_COLUMNS.map(({ key }) => key));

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


        const user_id = String(row.user_id || '').trim();

        if (!user_id) {
          throw new Error('user_id is required');
        }


        const role_name = String(row.role_name || '').trim();

        if (!role_name) {
          throw new Error('role_name is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const phone = String(row.phone || '').trim();

        if (!phone) {
          throw new Error('phone is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          staff_name,

          user_id,

          role_name,

          store_name,

          phone,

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
      ApprovalEntityType.STORE_STAFF_ACCOUNT,
      'storeStaffAccount',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.STORE_STAFF_ACCOUNT,
      'storeStaffAccount',
      actor,
      reason
    );
  }
}

export default new StoreStaffAccountService();
