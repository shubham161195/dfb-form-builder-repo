
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { DemoFormTesting, Prisma } from '@prisma/client';
import { DemoFormTestingStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toDemoFormTestingStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  DEMO_FORM_TESTING_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { DemoFormTestingListFilter } from '@repositories/demo-form-testing.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import demoFormTestingRepository from '@repositories/demo-form-testing.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const DEMO_FORM_TESTING_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'multi_select', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'multi_images', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'menu_items', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'state_id', sample: '1' },

  { key: 'district_id', sample: '1' },

  { key: 'status', sample: 'active' },
];

interface DemoFormTestingQueryOptions {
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

type DemoFormTestingCreatePayload = {

  name: string;

  multi_select?: Prisma.JsonValue | null;

  multi_images?: Prisma.JsonValue | null;

  menu_items?: Prisma.JsonValue | null;

  state_id?: number | null;

  district_id?: number | null;

  country_id?: string | null;

  external_state_id?: string | null;

  city_id?: string | null;

  status?: 'active' | 'inactive';
};

type DemoFormTestingUpdatePayload = Partial<DemoFormTestingCreatePayload>;

export interface DemoFormTestingListResult {
  data: DemoFormTesting[];
  pagination: PaginatedResult<DemoFormTesting>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type DemoFormTestingMutationResult = ApprovalMutationResult<DemoFormTesting>;

export type DemoFormTestingExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface DemoFormTestingExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class DemoFormTestingService {
  private normalizeStatus(status?: string): DemoFormTestingStatus {
    return status?.toLowerCase() === 'inactive' ? DemoFormTestingStatus.INACTIVE : DemoFormTestingStatus.ACTIVE;
  }

  private buildCreatePayload(data: DemoFormTestingCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      multiSelect: data.multi_select ?? null,

      multiImages: data.multi_images ?? null,

      menuItems: data.menu_items ?? null,

      stateId: data.state_id ?? null,

      districtId: data.district_id ?? null,

      countryId: data.country_id ?? null,

      externalStateId: data.external_state_id ?? null,

      cityId: data.city_id ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: DemoFormTestingUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      multiSelect: data.multi_select !== undefined
        ? data.multi_select
        : undefined,

      multiImages: data.multi_images !== undefined
        ? data.multi_images
        : undefined,

      menuItems: data.menu_items !== undefined
        ? data.menu_items
        : undefined,

      stateId: data.state_id !== undefined
        ? data.state_id
        : undefined,

      districtId: data.district_id !== undefined
        ? data.district_id
        : undefined,

      countryId: data.country_id !== undefined
        ? data.country_id
        : undefined,

      externalStateId: data.external_state_id !== undefined
        ? data.external_state_id
        : undefined,

      cityId: data.city_id !== undefined
        ? data.city_id
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private demoFormTestingToSnapshot(record: DemoFormTesting): Record<string, unknown> {
    return {

      name: record.name,

      multiSelect: record.multiSelect,

      multiImages: record.multiImages,

      menuItems: record.menuItems,

      stateId: record.stateId,

      districtId: record.districtId,

      countryId: record.countryId,

      externalStateId: record.externalStateId,

      cityId: record.cityId,

      status: record.status.toLowerCase(),
    };
  }

  private async loadDemoFormTesting(entityId: number): Promise<DemoFormTesting> {
    const record = await demoFormTestingRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`DemoFormTesting ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: DemoFormTestingCreatePayload, actor: ApprovalActor): Promise<DemoFormTestingMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.DEMO_FORM_TESTING,
          menuRoute: MenuRoute.DEMO_FORM_TESTINGS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadDemoFormTesting(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`DemoFormTesting created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`DemoFormTesting create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating demoFormTesting:');
      throw error;
    }
  }

  async findAll(options: DemoFormTestingQueryOptions = {}): Promise<DemoFormTestingListResult> {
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

      const { data, total } = await demoFormTestingRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.DEMO_FORM_TESTING,
        MenuRoute.DEMO_FORM_TESTINGS,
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
      logger.error({ error }, 'Error fetching demoFormTestings:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return demoFormTestingRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching demoFormTesting with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: DemoFormTestingUpdatePayload,
    actor: ApprovalActor
  ): Promise<DemoFormTestingMutationResult | null> {
    try {
      const existing = await demoFormTestingRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.DEMO_FORM_TESTING,
          menuRoute: MenuRoute.DEMO_FORM_TESTINGS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.demoFormTestingToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadDemoFormTesting(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`DemoFormTesting updated: id ${id}`);
      } else {
        logger.info(`DemoFormTesting update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating demoFormTesting with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<DemoFormTestingMutationResult | null> {
    try {
      const existing = await demoFormTestingRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('DemoFormTesting is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.DEMO_FORM_TESTING,
          menuRoute: MenuRoute.DEMO_FORM_TESTINGS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.demoFormTestingToSnapshot(existing),
        },
        (entityId) => this.loadDemoFormTesting(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`DemoFormTesting deleted (soft): id ${id}`);
      } else {
        logger.info(`DemoFormTesting delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting demoFormTesting with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: DemoFormTestingQueryOptions = {}): Promise<{
    data: DemoFormTesting[];
    pagination: DemoFormTestingListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await demoFormTestingRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active demoFormTestings:');
      throw error;
    }
  }

  async exportToExcel(options: DemoFormTestingExportOptions = {}): Promise<DemoFormTestingExportResult> {
    try {
      const filter: DemoFormTestingListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await demoFormTestingRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        multi_select: record.multiSelect,


        multi_images: record.multiImages,


        menu_items: record.menuItems,


        state_id: record.stateId ?? "",


        district_id: record.districtId ?? "",

        country_id: record.countryId ?? "",

        external_state_id: record.externalStateId ?? "",

        city_id: record.cityId ?? "",


        status: record.status === DemoFormTestingStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'DemoFormTestings',
        columns: DEMO_FORM_TESTING_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`DemoFormTesting export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('demo-form-testings-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting demoFormTestings to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<DemoFormTesting | null> {
    try {
      const existing = await demoFormTestingRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toDemoFormTestingStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await demoFormTestingRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`DemoFormTesting status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating demoFormTesting status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return demoFormTestingRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking demoFormTesting name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(DEMO_FORM_TESTING_IMPORT_COLUMNS, format, 'demo-form-testings');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, DEMO_FORM_TESTING_IMPORT_COLUMNS.map(({ key }) => key));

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


        const multi_select = String(row.multi_select || '').trim();

        if (!multi_select) {
          throw new Error('multi_select is required');
        }


        const multi_images = String(row.multi_images || '').trim();

        if (!multi_images) {
          throw new Error('multi_images is required');
        }


        const menu_items = String(row.menu_items || '').trim();

        if (!menu_items) {
          throw new Error('menu_items is required');
        }


        const state_idRaw = String(row.state_id || '').trim();
        const state_id = state_idRaw === '' ? null : Number(state_idRaw);
        if (state_idRaw !== '' && Number.isNaN(state_id)) {
          throw new Error('state_id must be a number');
        }


        const district_idRaw = String(row.district_id || '').trim();
        const district_id = district_idRaw === '' ? null : Number(district_idRaw);
        if (district_idRaw !== '' && Number.isNaN(district_id)) {
          throw new Error('district_id must be a number');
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

          multi_select,

          multi_images,

          menu_items,

          state_id,

          district_id,

          status,
        };


        const existing = await demoFormTestingRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`DemoFormTesting not found for update: ${name}`);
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
      ApprovalEntityType.DEMO_FORM_TESTING,
      'demoFormTesting',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.DEMO_FORM_TESTING,
      'demoFormTesting',
      actor,
      reason
    );
  }
}

export default new DemoFormTestingService();
