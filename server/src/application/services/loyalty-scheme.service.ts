
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { LoyaltyScheme, Prisma } from '@prisma/client';
import { LoyaltySchemeStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toLoyaltySchemeStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  LOYALTY_SCHEME_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { LoyaltySchemeListFilter } from '@repositories/loyalty-scheme.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import loyaltySchemeRepository from '@repositories/loyalty-scheme.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const LOYALTY_SCHEME_IMPORT_COLUMNS = [

  { key: 'customer_name', sample: 'Sample' },

  { key: 'tier_name', sample: 'Sample' },

  { key: 'email', sample: 'sample@example.com' },

  { key: 'phone', sample: 'Sample' },

  { key: 'loyalty_number', sample: 'Sample' },

  { key: 'points_per_hundred', sample: '1' },

  { key: 'spend_threshold', sample: '1' },

  { key: 'offer_name', sample: 'Sample' },

  { key: 'city', sample: 'Sample' },

  { key: 'start_date', sample: 'Sample' },

  { key: 'end_date', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface LoyaltySchemeQueryOptions {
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

type LoyaltySchemeCreatePayload = {

  customer_name: string;

  tier_name: string;

  email: string;

  phone: string;

  loyalty_number: string;

  points_per_hundred: number;

  spend_threshold: number;

  offer_name: string;

  city: string;

  start_date: string;

  end_date: string;

  status?: 'active' | 'inactive';
};

type LoyaltySchemeUpdatePayload = Partial<LoyaltySchemeCreatePayload>;

export interface LoyaltySchemeListResult {
  data: LoyaltyScheme[];
  pagination: PaginatedResult<LoyaltyScheme>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type LoyaltySchemeMutationResult = ApprovalMutationResult<LoyaltyScheme>;

export type LoyaltySchemeExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface LoyaltySchemeExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class LoyaltySchemeService {
  private normalizeStatus(status?: string): LoyaltySchemeStatus {
    return status?.toLowerCase() === 'inactive' ? LoyaltySchemeStatus.INACTIVE : LoyaltySchemeStatus.ACTIVE;
  }

  private buildCreatePayload(data: LoyaltySchemeCreatePayload): Record<string, unknown> {
    return {

      customerName: data.customer_name,

      tierName: data.tier_name,

      email: data.email,

      phone: data.phone,

      loyaltyNumber: data.loyalty_number,

      pointsPerHundred: data.points_per_hundred,

      spendThreshold: data.spend_threshold,

      offerName: data.offer_name,

      city: data.city,

      startDate: data.start_date,

      endDate: data.end_date,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: LoyaltySchemeUpdatePayload): Record<string, unknown> {
    return {

      customerName: data.customer_name !== undefined
        ? data.customer_name
        : undefined,

      tierName: data.tier_name !== undefined
        ? data.tier_name
        : undefined,

      email: data.email !== undefined
        ? data.email
        : undefined,

      phone: data.phone !== undefined
        ? data.phone
        : undefined,

      loyaltyNumber: data.loyalty_number !== undefined
        ? data.loyalty_number
        : undefined,

      pointsPerHundred: data.points_per_hundred !== undefined
        ? data.points_per_hundred
        : undefined,

      spendThreshold: data.spend_threshold !== undefined
        ? data.spend_threshold
        : undefined,

      offerName: data.offer_name !== undefined
        ? data.offer_name
        : undefined,

      city: data.city !== undefined
        ? data.city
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

  private loyaltySchemeToSnapshot(record: LoyaltyScheme): Record<string, unknown> {
    return {

      customerName: record.customerName,

      tierName: record.tierName,

      email: record.email,

      phone: record.phone,

      loyaltyNumber: record.loyaltyNumber,

      pointsPerHundred: record.pointsPerHundred,

      spendThreshold: record.spendThreshold,

      offerName: record.offerName,

      city: record.city,

      startDate: record.startDate,

      endDate: record.endDate,

      status: record.status.toLowerCase(),
    };
  }

  private async loadLoyaltyScheme(entityId: number): Promise<LoyaltyScheme> {
    const record = await loyaltySchemeRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`LoyaltyScheme ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: LoyaltySchemeCreatePayload, actor: ApprovalActor): Promise<LoyaltySchemeMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.LOYALTY_SCHEME,
          menuRoute: MenuRoute.LOYALTY_SCHEMES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadLoyaltyScheme(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`LoyaltyScheme created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`LoyaltyScheme create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating loyaltyScheme:');
      throw error;
    }
  }

  async findAll(options: LoyaltySchemeQueryOptions = {}): Promise<LoyaltySchemeListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'customer_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await loyaltySchemeRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.LOYALTY_SCHEME,
        MenuRoute.LOYALTY_SCHEMES,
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
      logger.error({ error }, 'Error fetching loyaltySchemes:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return loyaltySchemeRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching loyaltyScheme with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: LoyaltySchemeUpdatePayload,
    actor: ApprovalActor
  ): Promise<LoyaltySchemeMutationResult | null> {
    try {
      const existing = await loyaltySchemeRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.LOYALTY_SCHEME,
          menuRoute: MenuRoute.LOYALTY_SCHEMES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.loyaltySchemeToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadLoyaltyScheme(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`LoyaltyScheme updated: id ${id}`);
      } else {
        logger.info(`LoyaltyScheme update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating loyaltyScheme with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<LoyaltySchemeMutationResult | null> {
    try {
      const existing = await loyaltySchemeRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('LoyaltyScheme is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.LOYALTY_SCHEME,
          menuRoute: MenuRoute.LOYALTY_SCHEMES,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.loyaltySchemeToSnapshot(existing),
        },
        (entityId) => this.loadLoyaltyScheme(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`LoyaltyScheme deleted (soft): id ${id}`);
      } else {
        logger.info(`LoyaltyScheme delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting loyaltyScheme with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: LoyaltySchemeQueryOptions = {}): Promise<{
    data: LoyaltyScheme[];
    pagination: LoyaltySchemeListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'customer_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await loyaltySchemeRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active loyaltySchemes:');
      throw error;
    }
  }

  async exportToExcel(options: LoyaltySchemeExportOptions = {}): Promise<LoyaltySchemeExportResult> {
    try {
      const filter: LoyaltySchemeListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await loyaltySchemeRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        customer_name: record.customerName,


        tier_name: record.tierName,


        email: record.email,


        phone: record.phone,


        loyalty_number: record.loyaltyNumber,


        points_per_hundred: record.pointsPerHundred,


        spend_threshold: record.spendThreshold,


        offer_name: record.offerName,


        city: record.city,


        start_date: record.startDate,


        end_date: record.endDate,


        status: record.status === LoyaltySchemeStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'LoyaltySchemes',
        columns: LOYALTY_SCHEME_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`LoyaltyScheme export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('loyalty-schemes-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting loyaltySchemes to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<LoyaltyScheme | null> {
    try {
      const existing = await loyaltySchemeRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toLoyaltySchemeStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await loyaltySchemeRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`LoyaltyScheme status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating loyaltyScheme status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(LOYALTY_SCHEME_IMPORT_COLUMNS, format, 'loyalty-schemes');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, LOYALTY_SCHEME_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const customer_name = String(row.customer_name || '').trim();

        if (!customer_name) {
          throw new Error('customer_name is required');
        }


        const tier_name = String(row.tier_name || '').trim();

        if (!tier_name) {
          throw new Error('tier_name is required');
        }


        const email = String(row.email || '').trim();

        if (!email) {
          throw new Error('email is required');
        }


        const phone = String(row.phone || '').trim();

        if (!phone) {
          throw new Error('phone is required');
        }


        const loyalty_number = String(row.loyalty_number || '').trim();

        if (!loyalty_number) {
          throw new Error('loyalty_number is required');
        }


        const points_per_hundredRaw = String(row.points_per_hundred || '').trim();
        const points_per_hundred = points_per_hundredRaw === '' ? null : Number(points_per_hundredRaw);
        if (points_per_hundredRaw !== '' && Number.isNaN(points_per_hundred)) {
          throw new Error('points_per_hundred must be a number');
        }

        if (points_per_hundred === null) {
          throw new Error('points_per_hundred is required');
        }


        const spend_thresholdRaw = String(row.spend_threshold || '').trim();
        const spend_threshold = spend_thresholdRaw === '' ? null : Number(spend_thresholdRaw);
        if (spend_thresholdRaw !== '' && Number.isNaN(spend_threshold)) {
          throw new Error('spend_threshold must be a number');
        }

        if (spend_threshold === null) {
          throw new Error('spend_threshold is required');
        }


        const offer_name = String(row.offer_name || '').trim();

        if (!offer_name) {
          throw new Error('offer_name is required');
        }


        const city = String(row.city || '').trim();

        if (!city) {
          throw new Error('city is required');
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

          customer_name,

          tier_name,

          email,

          phone,

          loyalty_number,

          points_per_hundred,

          spend_threshold,

          offer_name,

          city,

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
      ApprovalEntityType.LOYALTY_SCHEME,
      'loyaltyScheme',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.LOYALTY_SCHEME,
      'loyaltyScheme',
      actor,
      reason
    );
  }
}

export default new LoyaltySchemeService();
