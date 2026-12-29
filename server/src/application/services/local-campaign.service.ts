
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { LocalCampaign, Prisma } from '@prisma/client';
import { LocalCampaignStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toLocalCampaignStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  LOCAL_CAMPAIGN_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { LocalCampaignListFilter } from '@repositories/local-campaign.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import localCampaignRepository from '@repositories/local-campaign.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const LOCAL_CAMPAIGN_IMPORT_COLUMNS = [

  { key: 'offer_name', sample: 'Sample' },

  { key: 'offer_type', sample: 'Sample' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'start_date', sample: 'Sample' },

  { key: 'end_date', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface LocalCampaignQueryOptions {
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

type LocalCampaignCreatePayload = {

  offer_name: string;

  offer_type: string;

  store_name: string;

  start_date: string;

  end_date: string;

  status?: 'active' | 'inactive';
};

type LocalCampaignUpdatePayload = Partial<LocalCampaignCreatePayload>;

export interface LocalCampaignListResult {
  data: LocalCampaign[];
  pagination: PaginatedResult<LocalCampaign>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type LocalCampaignMutationResult = ApprovalMutationResult<LocalCampaign>;

export type LocalCampaignExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface LocalCampaignExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class LocalCampaignService {
  private normalizeStatus(status?: string): LocalCampaignStatus {
    return status?.toLowerCase() === 'inactive' ? LocalCampaignStatus.INACTIVE : LocalCampaignStatus.ACTIVE;
  }

  private buildCreatePayload(data: LocalCampaignCreatePayload): Record<string, unknown> {
    return {

      offerName: data.offer_name,

      offerType: data.offer_type,

      storeName: data.store_name,

      startDate: data.start_date,

      endDate: data.end_date,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: LocalCampaignUpdatePayload): Record<string, unknown> {
    return {

      offerName: data.offer_name !== undefined
        ? data.offer_name
        : undefined,

      offerType: data.offer_type !== undefined
        ? data.offer_type
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      startDate: data.start_date !== undefined
        ? data.start_date
        : undefined,

      endDate: data.end_date !== undefined
        ? data.end_date
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private localCampaignToSnapshot(record: LocalCampaign): Record<string, unknown> {
    return {

      offerName: record.offerName,

      offerType: record.offerType,

      storeName: record.storeName,

      startDate: record.startDate,

      endDate: record.endDate,

      status: record.status.toLowerCase(),
    };
  }

  private async loadLocalCampaign(entityId: number): Promise<LocalCampaign> {
    const record = await localCampaignRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`LocalCampaign ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: LocalCampaignCreatePayload, actor: ApprovalActor): Promise<LocalCampaignMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.LOCAL_CAMPAIGN,
          menuRoute: MenuRoute.LOCAL_CAMPAIGNS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadLocalCampaign(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`LocalCampaign created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`LocalCampaign create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating localCampaign:');
      throw error;
    }
  }

  async findAll(options: LocalCampaignQueryOptions = {}): Promise<LocalCampaignListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'offer_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await localCampaignRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.LOCAL_CAMPAIGN,
        MenuRoute.LOCAL_CAMPAIGNS,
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
      logger.error({ error }, 'Error fetching localCampaigns:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return localCampaignRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching localCampaign with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: LocalCampaignUpdatePayload,
    actor: ApprovalActor
  ): Promise<LocalCampaignMutationResult | null> {
    try {
      const existing = await localCampaignRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.LOCAL_CAMPAIGN,
          menuRoute: MenuRoute.LOCAL_CAMPAIGNS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.localCampaignToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadLocalCampaign(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`LocalCampaign updated: id ${id}`);
      } else {
        logger.info(`LocalCampaign update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating localCampaign with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<LocalCampaignMutationResult | null> {
    try {
      const existing = await localCampaignRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('LocalCampaign is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.LOCAL_CAMPAIGN,
          menuRoute: MenuRoute.LOCAL_CAMPAIGNS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.localCampaignToSnapshot(existing),
        },
        (entityId) => this.loadLocalCampaign(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`LocalCampaign deleted (soft): id ${id}`);
      } else {
        logger.info(`LocalCampaign delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting localCampaign with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: LocalCampaignQueryOptions = {}): Promise<{
    data: LocalCampaign[];
    pagination: LocalCampaignListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'offer_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await localCampaignRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active localCampaigns:');
      throw error;
    }
  }

  async exportToExcel(options: LocalCampaignExportOptions = {}): Promise<LocalCampaignExportResult> {
    try {
      const filter: LocalCampaignListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await localCampaignRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        offer_name: record.offerName,


        offer_type: record.offerType,


        store_name: record.storeName,


        start_date: record.startDate,


        end_date: record.endDate,


        status: record.status === LocalCampaignStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'LocalCampaigns',
        columns: LOCAL_CAMPAIGN_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`LocalCampaign export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('local-campaigns-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting localCampaigns to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<LocalCampaign | null> {
    try {
      const existing = await localCampaignRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toLocalCampaignStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await localCampaignRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`LocalCampaign status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating localCampaign status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(LOCAL_CAMPAIGN_IMPORT_COLUMNS, format, 'local-campaigns');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, LOCAL_CAMPAIGN_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const offer_name = String(row.offer_name || '').trim();

        if (!offer_name) {
          throw new Error('offer_name is required');
        }


        const offer_type = String(row.offer_type || '').trim();

        if (!offer_type) {
          throw new Error('offer_type is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const start_date = String(row.start_date || '').trim();

        if (!start_date) {
          throw new Error('start_date is required');
        }


        const end_date = String(row.end_date || '').trim();

        if (!end_date) {
          throw new Error('end_date is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          offer_name,

          offer_type,

          store_name,

          start_date,

          end_date,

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
      ApprovalEntityType.LOCAL_CAMPAIGN,
      'localCampaign',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.LOCAL_CAMPAIGN,
      'localCampaign',
      actor,
      reason
    );
  }
}

export default new LocalCampaignService();
