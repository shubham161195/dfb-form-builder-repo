
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { QaComprehensiveFieldCoverage20261105, Prisma } from '@prisma/client';
import { QaComprehensiveFieldCoverage20261105Status } from '@application/databases/prisma/sqlite-enums';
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
import { toQaComprehensiveFieldCoverage20261105Status } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  QA_COMPREHENSIVE_FIELD_COVERAGE20261105_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { QaComprehensiveFieldCoverage20261105ListFilter } from '@repositories/qa-comprehensive-field-coverage20261105.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import qaComprehensiveFieldCoverage20261105Repository from '@repositories/qa-comprehensive-field-coverage20261105.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const QA_COMPREHENSIVE_FIELD_COVERAGE20261105_IMPORT_COLUMNS = [

  { key: 'state', sample: '1' },

  { key: 'district', sample: '1' },

  { key: 'city', sample: '1' },

  { key: 'full_name', sample: 'Sample' },

  { key: 'contact_method', sample: 'Sample' },

  { key: 'file_upload', sample: 'Sample' },

  { key: 'theme_color', sample: 'Sample' },

  { key: 'start_date', sample: 'Sample' },

  { key: 'appointment', sample: 'Sample' },

  { key: 'email_address', sample: 'sample@example.com' },

  { key: 'internal_token', sample: 'Sample' },

  { key: 'billing_month', sample: 'Sample' },

  { key: 'age', sample: '1' },

  { key: 'account_password', sample: 'Sample' },

  { key: 'satisfaction', sample: '1' },

  { key: 'search_term', sample: 'Sample' },

  { key: 'telephone', sample: 'Sample' },

  { key: 'preferred_time', sample: 'Sample' },

  { key: 'website', sample: 'Sample' },

  { key: 'reporting_week', sample: 'Sample' },

  { key: 'interests', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'status', sample: 'active' },
];

interface QaComprehensiveFieldCoverage20261105QueryOptions {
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

type QaComprehensiveFieldCoverage20261105CreatePayload = {

  state: number;

  district: number;

  city: number;

  full_name: string;

  contact_method: string;

  file_upload?: string | null;

  theme_color?: string | null;

  start_date?: string | null;

  appointment?: string | null;

  email_address?: string | null;

  internal_token?: string | null;

  billing_month?: string | null;

  age?: number | null;

  account_password?: string | null;

  satisfaction?: number | null;

  search_term?: string | null;

  telephone?: string | null;

  preferred_time?: string | null;

  website?: string | null;

  reporting_week?: string | null;

  interests?: Prisma.JsonValue | null;

  multi_select?: Prisma.JsonValue | null;

  multi_image?: Prisma.JsonValue | null;

  multi_file?: Prisma.JsonValue | null;

  table?: Prisma.JsonValue | null;

  status?: 'active' | 'inactive';
};

type QaComprehensiveFieldCoverage20261105UpdatePayload = Partial<QaComprehensiveFieldCoverage20261105CreatePayload>;

export interface QaComprehensiveFieldCoverage20261105ListResult {
  data: QaComprehensiveFieldCoverage20261105[];
  pagination: PaginatedResult<QaComprehensiveFieldCoverage20261105>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type QaComprehensiveFieldCoverage20261105MutationResult = ApprovalMutationResult<QaComprehensiveFieldCoverage20261105>;

export type QaComprehensiveFieldCoverage20261105ExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface QaComprehensiveFieldCoverage20261105ExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class QaComprehensiveFieldCoverage20261105Service {
  private normalizeStatus(status?: string): QaComprehensiveFieldCoverage20261105Status {
    return status?.toLowerCase() === 'inactive' ? QaComprehensiveFieldCoverage20261105Status.INACTIVE : QaComprehensiveFieldCoverage20261105Status.ACTIVE;
  }

  private buildCreatePayload(data: QaComprehensiveFieldCoverage20261105CreatePayload): Record<string, unknown> {
    return {

      state: data.state,

      district: data.district,

      city: data.city,

      fullName: data.full_name,

      contactMethod: data.contact_method,

      fileUpload: data.file_upload ?? null,

      themeColor: data.theme_color ?? null,

      startDate: data.start_date ?? null,

      appointment: data.appointment ?? null,

      emailAddress: data.email_address ?? null,

      internalToken: data.internal_token ?? null,

      billingMonth: data.billing_month ?? null,

      age: data.age ?? null,

      accountPassword: data.account_password ?? null,

      satisfaction: data.satisfaction ?? null,

      searchTerm: data.search_term ?? null,

      telephone: data.telephone ?? null,

      preferredTime: data.preferred_time ?? null,

      website: data.website ?? null,

      reportingWeek: data.reporting_week ?? null,

      interests: data.interests ?? null,

      multiSelect: data.multi_select ?? null,

      multiImage: data.multi_image ?? null,

      multiFile: data.multi_file ?? null,

      tableData: data.table ?? null,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: QaComprehensiveFieldCoverage20261105UpdatePayload): Record<string, unknown> {
    return {

      state: data.state !== undefined
        ? data.state
        : undefined,

      district: data.district !== undefined
        ? data.district
        : undefined,

      city: data.city !== undefined
        ? data.city
        : undefined,

      fullName: data.full_name !== undefined
        ? data.full_name
        : undefined,

      contactMethod: data.contact_method !== undefined
        ? data.contact_method
        : undefined,

      fileUpload: data.file_upload !== undefined
        ? data.file_upload
        : undefined,

      themeColor: data.theme_color !== undefined
        ? data.theme_color
        : undefined,

      startDate: data.start_date !== undefined
        ? data.start_date
        : undefined,

      appointment: data.appointment !== undefined
        ? data.appointment
        : undefined,

      emailAddress: data.email_address !== undefined
        ? data.email_address
        : undefined,

      internalToken: data.internal_token !== undefined
        ? data.internal_token
        : undefined,

      billingMonth: data.billing_month !== undefined
        ? data.billing_month
        : undefined,

      age: data.age !== undefined
        ? data.age
        : undefined,

      accountPassword: data.account_password !== undefined
        ? data.account_password
        : undefined,

      satisfaction: data.satisfaction !== undefined
        ? data.satisfaction
        : undefined,

      searchTerm: data.search_term !== undefined
        ? data.search_term
        : undefined,

      telephone: data.telephone !== undefined
        ? data.telephone
        : undefined,

      preferredTime: data.preferred_time !== undefined
        ? data.preferred_time
        : undefined,

      website: data.website !== undefined
        ? data.website
        : undefined,

      reportingWeek: data.reporting_week !== undefined
        ? data.reporting_week
        : undefined,

      interests: data.interests !== undefined
        ? data.interests
        : undefined,

      multiSelect: data.multi_select !== undefined
        ? data.multi_select
        : undefined,

      multiImage: data.multi_image !== undefined
        ? data.multi_image
        : undefined,

      multiFile: data.multi_file !== undefined
        ? data.multi_file
        : undefined,

      tableData: data.table !== undefined
        ? data.table
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private qaComprehensiveFieldCoverage20261105ToSnapshot(record: QaComprehensiveFieldCoverage20261105): Record<string, unknown> {
    return {

      state: record.state,

      district: record.district,

      city: record.city,

      fullName: record.fullName,

      contactMethod: record.contactMethod,

      fileUpload: record.fileUpload,

      themeColor: record.themeColor,

      startDate: record.startDate,

      appointment: record.appointment,

      emailAddress: record.emailAddress,

      internalToken: record.internalToken,

      billingMonth: record.billingMonth,

      age: record.age,

      accountPassword: record.accountPassword,

      satisfaction: record.satisfaction,

      searchTerm: record.searchTerm,

      telephone: record.telephone,

      preferredTime: record.preferredTime,

      website: record.website,

      reportingWeek: record.reportingWeek,

      interests: record.interests,

      multiSelect: record.multiSelect,

      multiImage: record.multiImage,

      multiFile: record.multiFile,

      tableData: record.tableData,

      status: record.status.toLowerCase(),
    };
  }

  private async loadQaComprehensiveFieldCoverage20261105(entityId: number): Promise<QaComprehensiveFieldCoverage20261105> {
    const record = await qaComprehensiveFieldCoverage20261105Repository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`QaComprehensiveFieldCoverage20261105 ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: QaComprehensiveFieldCoverage20261105CreatePayload, actor: ApprovalActor): Promise<QaComprehensiveFieldCoverage20261105MutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
          menuRoute: MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadQaComprehensiveFieldCoverage20261105(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`QaComprehensiveFieldCoverage20261105 created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`QaComprehensiveFieldCoverage20261105 create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating qaComprehensiveFieldCoverage20261105:');
      throw error;
    }
  }

  async findAll(options: QaComprehensiveFieldCoverage20261105QueryOptions = {}): Promise<QaComprehensiveFieldCoverage20261105ListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'state',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await qaComprehensiveFieldCoverage20261105Repository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
        MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S,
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
      logger.error({ error }, 'Error fetching qaComprehensiveFieldCoverage20261105s:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return qaComprehensiveFieldCoverage20261105Repository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching qaComprehensiveFieldCoverage20261105 with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: QaComprehensiveFieldCoverage20261105UpdatePayload,
    actor: ApprovalActor
  ): Promise<QaComprehensiveFieldCoverage20261105MutationResult | null> {
    try {
      const existing = await qaComprehensiveFieldCoverage20261105Repository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
          menuRoute: MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.qaComprehensiveFieldCoverage20261105ToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadQaComprehensiveFieldCoverage20261105(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`QaComprehensiveFieldCoverage20261105 updated: id ${id}`);
      } else {
        logger.info(`QaComprehensiveFieldCoverage20261105 update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating qaComprehensiveFieldCoverage20261105 with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<QaComprehensiveFieldCoverage20261105MutationResult | null> {
    try {
      const existing = await qaComprehensiveFieldCoverage20261105Repository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('QaComprehensiveFieldCoverage20261105 is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
          menuRoute: MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.qaComprehensiveFieldCoverage20261105ToSnapshot(existing),
        },
        (entityId) => this.loadQaComprehensiveFieldCoverage20261105(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`QaComprehensiveFieldCoverage20261105 deleted (soft): id ${id}`);
      } else {
        logger.info(`QaComprehensiveFieldCoverage20261105 delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting qaComprehensiveFieldCoverage20261105 with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: QaComprehensiveFieldCoverage20261105QueryOptions = {}): Promise<{
    data: QaComprehensiveFieldCoverage20261105[];
    pagination: QaComprehensiveFieldCoverage20261105ListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'state',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await qaComprehensiveFieldCoverage20261105Repository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active qaComprehensiveFieldCoverage20261105s:');
      throw error;
    }
  }

  async exportToExcel(options: QaComprehensiveFieldCoverage20261105ExportOptions = {}): Promise<QaComprehensiveFieldCoverage20261105ExportResult> {
    try {
      const filter: QaComprehensiveFieldCoverage20261105ListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await qaComprehensiveFieldCoverage20261105Repository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        state: record.state,


        district: record.district,


        city: record.city,


        full_name: record.fullName,


        contact_method: record.contactMethod,


        file_upload: record.fileUpload,


        theme_color: record.themeColor,


        start_date: record.startDate,


        appointment: record.appointment,


        email_address: record.emailAddress,


        internal_token: record.internalToken,


        billing_month: record.billingMonth,


        age: record.age,


        account_password: record.accountPassword,


        satisfaction: record.satisfaction,


        search_term: record.searchTerm,


        telephone: record.telephone,


        preferred_time: record.preferredTime,


        website: record.website,


        reporting_week: record.reportingWeek,


        interests: record.interests,


        status: record.status === QaComprehensiveFieldCoverage20261105Status.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'QaComprehensiveFieldCoverage20261105s',
        columns: QA_COMPREHENSIVE_FIELD_COVERAGE20261105_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`QaComprehensiveFieldCoverage20261105 export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('qa-comprehensive-field-coverage20261105s-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting qaComprehensiveFieldCoverage20261105s to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<QaComprehensiveFieldCoverage20261105 | null> {
    try {
      const existing = await qaComprehensiveFieldCoverage20261105Repository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toQaComprehensiveFieldCoverage20261105Status(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await qaComprehensiveFieldCoverage20261105Repository.update(id, {
        status: nextStatus,
      });

      logger.info(`QaComprehensiveFieldCoverage20261105 status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating qaComprehensiveFieldCoverage20261105 status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(QA_COMPREHENSIVE_FIELD_COVERAGE20261105_IMPORT_COLUMNS, format, 'qa-comprehensive-field-coverage20261105s');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, QA_COMPREHENSIVE_FIELD_COVERAGE20261105_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const stateRaw = String(row.state || '').trim();
        const state = stateRaw === '' ? null : Number(stateRaw);
        if (stateRaw !== '' && Number.isNaN(state)) {
          throw new Error('state must be a number');
        }

        if (state === null) {
          throw new Error('state is required');
        }


        const districtRaw = String(row.district || '').trim();
        const district = districtRaw === '' ? null : Number(districtRaw);
        if (districtRaw !== '' && Number.isNaN(district)) {
          throw new Error('district must be a number');
        }

        if (district === null) {
          throw new Error('district is required');
        }


        const cityRaw = String(row.city || '').trim();
        const city = cityRaw === '' ? null : Number(cityRaw);
        if (cityRaw !== '' && Number.isNaN(city)) {
          throw new Error('city must be a number');
        }

        if (city === null) {
          throw new Error('city is required');
        }


        const full_name = String(row.full_name || '').trim();

        if (!full_name) {
          throw new Error('full_name is required');
        }


        const contact_method = String(row.contact_method || '').trim();

        if (!contact_method) {
          throw new Error('contact_method is required');
        }


        const file_upload = String(row.file_upload || '').trim();

        if (!file_upload) {
          throw new Error('file_upload is required');
        }


        const theme_color = String(row.theme_color || '').trim();

        if (!theme_color) {
          throw new Error('theme_color is required');
        }


        const start_date = String(row.start_date || '').trim();

        if (!start_date) {
          throw new Error('start_date is required');
        }


        const appointment = String(row.appointment || '').trim();

        if (!appointment) {
          throw new Error('appointment is required');
        }


        const email_address = String(row.email_address || '').trim();

        if (!email_address) {
          throw new Error('email_address is required');
        }


        const internal_token = String(row.internal_token || '').trim();

        if (!internal_token) {
          throw new Error('internal_token is required');
        }


        const billing_month = String(row.billing_month || '').trim();

        if (!billing_month) {
          throw new Error('billing_month is required');
        }


        const ageRaw = String(row.age || '').trim();
        const age = ageRaw === '' ? null : Number(ageRaw);
        if (ageRaw !== '' && Number.isNaN(age)) {
          throw new Error('age must be a number');
        }

        if (age === null) {
          throw new Error('age is required');
        }


        const account_password = String(row.account_password || '').trim();

        if (!account_password) {
          throw new Error('account_password is required');
        }


        const satisfactionRaw = String(row.satisfaction || '').trim();
        const satisfaction = satisfactionRaw === '' ? null : Number(satisfactionRaw);
        if (satisfactionRaw !== '' && Number.isNaN(satisfaction)) {
          throw new Error('satisfaction must be a number');
        }

        if (satisfaction === null) {
          throw new Error('satisfaction is required');
        }


        const search_term = String(row.search_term || '').trim();

        if (!search_term) {
          throw new Error('search_term is required');
        }


        const telephone = String(row.telephone || '').trim();

        if (!telephone) {
          throw new Error('telephone is required');
        }


        const preferred_time = String(row.preferred_time || '').trim();

        if (!preferred_time) {
          throw new Error('preferred_time is required');
        }


        const website = String(row.website || '').trim();

        if (!website) {
          throw new Error('website is required');
        }


        const reporting_week = String(row.reporting_week || '').trim();

        if (!reporting_week) {
          throw new Error('reporting_week is required');
        }


        const interests = String(row.interests || '').trim();

        if (!interests) {
          throw new Error('interests is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          state,

          district,

          city,

          full_name,

          contact_method,

          file_upload,

          theme_color,

          start_date,

          appointment,

          email_address,

          internal_token,

          billing_month,

          age,

          account_password,

          satisfaction,

          search_term,

          telephone,

          preferred_time,

          website,

          reporting_week,

          interests,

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
      ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
      'qaComprehensiveFieldCoverage20261105',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105,
      'qaComprehensiveFieldCoverage20261105',
      actor,
      reason
    );
  }
}

export default new QaComprehensiveFieldCoverage20261105Service();
