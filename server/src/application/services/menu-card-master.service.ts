import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { MenuCardMaster, Prisma } from '@prisma/client';
import { MenuCardStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toMenuCardStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  MENU_CARD_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { MenuCardListFilter } from '@repositories/menu-card.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import menuCardRepository from '@repositories/menu-card.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const MENU_CARD_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'menu_card', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'status', sample: 'active' },
];

interface MenuCardMasterQueryOptions {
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

type MenuCardMasterCreatePayload = {

  name: string;

  menu_card?: Prisma.JsonValue | null;

  status?: 'active' | 'inactive';
};

type MenuCardMasterUpdatePayload = Partial<MenuCardMasterCreatePayload>;

export interface MenuCardListResult {
  data: MenuCardMaster[];
  pagination: PaginatedResult<MenuCardMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type MenuCardMutationResult = ApprovalMutationResult<MenuCardMaster>;

export type MenuCardExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface MenuCardExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class MenuCardMasterService {
  private normalizeStatus(status?: string): MenuCardStatus {
    return status?.toLowerCase() === 'inactive' ? MenuCardStatus.INACTIVE : MenuCardStatus.ACTIVE;
  }

  private buildCreatePayload(data: MenuCardMasterCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      menuCard: data.menu_card ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: MenuCardMasterUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      menuCard: data.menu_card !== undefined
        ? data.menu_card
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private menuCardToSnapshot(record: MenuCardMaster): Record<string, unknown> {
    return {

      name: record.name,

      menuCard: record.menuCard,

      status: record.status.toLowerCase(),
    };
  }

  private async loadMenuCard(entityId: number): Promise<MenuCardMaster> {
    const record = await menuCardRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`MenuCard ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: MenuCardMasterCreatePayload, actor: ApprovalActor): Promise<MenuCardMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.MENU_CARD,
          menuRoute: MenuRoute.MENU_CARDS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadMenuCard(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`MenuCard created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`MenuCard create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating menu-card:');
      throw error;
    }
  }

  async findAll(options: MenuCardMasterQueryOptions = {}): Promise<MenuCardListResult> {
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

      const { data, total } = await menuCardRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.MENU_CARD,
        MenuRoute.MENU_CARDS,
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
      logger.error({ error }, 'Error fetching menu-cards:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return menuCardRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching menu-card with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: MenuCardMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<MenuCardMutationResult | null> {
    try {
      const existing = await menuCardRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.MENU_CARD,
          menuRoute: MenuRoute.MENU_CARDS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.menuCardToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadMenuCard(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`MenuCard updated: id ${id}`);
      } else {
        logger.info(`MenuCard update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating menu-card with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<MenuCardMutationResult | null> {
    try {
      const existing = await menuCardRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('MenuCard is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.MENU_CARD,
          menuRoute: MenuRoute.MENU_CARDS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.menuCardToSnapshot(existing),
        },
        (entityId) => this.loadMenuCard(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`MenuCard deleted (soft): id ${id}`);
      } else {
        logger.info(`MenuCard delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting menu-card with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: MenuCardMasterQueryOptions = {}): Promise<{
    data: MenuCardListResult['data'];
    pagination: MenuCardListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await menuCardRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active menu-cards:');
      throw error;
    }
  }

  async exportToExcel(options: MenuCardExportOptions = {}): Promise<MenuCardExportResult> {
    try {
      const filter: MenuCardListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await menuCardRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        menu_card: record.menuCard,


        status: record.status === MenuCardStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Menu-cards',
        columns: MENU_CARD_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`MenuCard export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('menu-cards-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting menu-cards to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<MenuCardMaster | null> {
    try {
      const existing = await menuCardRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toMenuCardStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await menuCardRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`MenuCard status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating menu-card status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return menuCardRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking menu-card name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(MENU_CARD_IMPORT_COLUMNS, format, 'menu-cards');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, MENU_CARD_IMPORT_COLUMNS.map(({ key }) => key));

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


        const menu_card = String(row.menu_card || '').trim();

        if (!menu_card) {
          throw new Error('menu_card is required');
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

          menu_card,

          status,
        };


        const existing = await menuCardRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`MenuCard not found for update: ${name}`);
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
      ApprovalEntityType.MENU_CARD,
      'menu-card',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.MENU_CARD,
      'menu-card',
      actor,
      reason
    );
  }
}

export default new MenuCardMasterService();
