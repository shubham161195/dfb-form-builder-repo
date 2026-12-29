
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { CentralVendor, Prisma } from '@prisma/client';
import { CentralVendorStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toCentralVendorStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  CENTRAL_VENDOR_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { CentralVendorListFilter } from '@repositories/central-vendor.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import centralVendorRepository from '@repositories/central-vendor.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const CENTRAL_VENDOR_IMPORT_COLUMNS = [

  { key: 'vendor_name', sample: 'Sample' },

  { key: 'vendor_id', sample: 'Sample' },

  { key: 'contact_person', sample: 'Sample' },

  { key: 'email', sample: 'sample@example.com' },

  { key: 'phone', sample: 'Sample' },

  { key: 'gst_number', sample: 'Sample' },

  { key: 'bank_account', sample: 'Sample' },

  { key: 'address', sample: 'Sample' },

  { key: 'compliance_document', sample: 'Sample' },

  { key: 'contract_reference', sample: 'Sample' },

  { key: 'sku_mapping', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface CentralVendorQueryOptions {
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

type CentralVendorCreatePayload = {

  vendor_name: string;

  vendor_id: string;

  contact_person: string;

  email: string;

  phone: string;

  gst_number: string;

  bank_account: string;

  address: string;

  compliance_document: string;

  contract_reference: string;

  sku_mapping: string;

  status?: 'active' | 'inactive';
};

type CentralVendorUpdatePayload = Partial<CentralVendorCreatePayload>;

export interface CentralVendorListResult {
  data: CentralVendor[];
  pagination: PaginatedResult<CentralVendor>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type CentralVendorMutationResult = ApprovalMutationResult<CentralVendor>;

export type CentralVendorExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface CentralVendorExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class CentralVendorService {
  private normalizeStatus(status?: string): CentralVendorStatus {
    return status?.toLowerCase() === 'inactive' ? CentralVendorStatus.INACTIVE : CentralVendorStatus.ACTIVE;
  }

  private buildCreatePayload(data: CentralVendorCreatePayload): Record<string, unknown> {
    return {

      vendorName: data.vendor_name,

      vendorId: data.vendor_id,

      contactPerson: data.contact_person,

      email: data.email,

      phone: data.phone,

      gstNumber: data.gst_number,

      bankAccount: data.bank_account,

      address: data.address,

      complianceDocument: data.compliance_document,

      contractReference: data.contract_reference,

      skuMapping: data.sku_mapping,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: CentralVendorUpdatePayload): Record<string, unknown> {
    return {

      vendorName: data.vendor_name !== undefined
        ? data.vendor_name
        : undefined,

      vendorId: data.vendor_id !== undefined
        ? data.vendor_id
        : undefined,

      contactPerson: data.contact_person !== undefined
        ? data.contact_person
        : undefined,

      email: data.email !== undefined
        ? data.email
        : undefined,

      phone: data.phone !== undefined
        ? data.phone
        : undefined,

      gstNumber: data.gst_number !== undefined
        ? data.gst_number
        : undefined,

      bankAccount: data.bank_account !== undefined
        ? data.bank_account
        : undefined,

      address: data.address !== undefined
        ? data.address
        : undefined,

      complianceDocument: data.compliance_document !== undefined
        ? data.compliance_document
        : undefined,

      contractReference: data.contract_reference !== undefined
        ? data.contract_reference
        : undefined,

      skuMapping: data.sku_mapping !== undefined
        ? data.sku_mapping
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private centralVendorToSnapshot(record: CentralVendor): Record<string, unknown> {
    return {

      vendorName: record.vendorName,

      vendorId: record.vendorId,

      contactPerson: record.contactPerson,

      email: record.email,

      phone: record.phone,

      gstNumber: record.gstNumber,

      bankAccount: record.bankAccount,

      address: record.address,

      complianceDocument: record.complianceDocument,

      contractReference: record.contractReference,

      skuMapping: record.skuMapping,

      status: record.status.toLowerCase(),
    };
  }

  private async loadCentralVendor(entityId: number): Promise<CentralVendor> {
    const record = await centralVendorRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`CentralVendor ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: CentralVendorCreatePayload, actor: ApprovalActor): Promise<CentralVendorMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.CENTRAL_VENDOR,
          menuRoute: MenuRoute.CENTRAL_VENDORS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadCentralVendor(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`CentralVendor created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`CentralVendor create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating centralVendor:');
      throw error;
    }
  }

  async findAll(options: CentralVendorQueryOptions = {}): Promise<CentralVendorListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'vendor_name',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await centralVendorRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.CENTRAL_VENDOR,
        MenuRoute.CENTRAL_VENDORS,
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
      logger.error({ error }, 'Error fetching centralVendors:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return centralVendorRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching centralVendor with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: CentralVendorUpdatePayload,
    actor: ApprovalActor
  ): Promise<CentralVendorMutationResult | null> {
    try {
      const existing = await centralVendorRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.CENTRAL_VENDOR,
          menuRoute: MenuRoute.CENTRAL_VENDORS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.centralVendorToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadCentralVendor(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`CentralVendor updated: id ${id}`);
      } else {
        logger.info(`CentralVendor update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating centralVendor with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<CentralVendorMutationResult | null> {
    try {
      const existing = await centralVendorRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('CentralVendor is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.CENTRAL_VENDOR,
          menuRoute: MenuRoute.CENTRAL_VENDORS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.centralVendorToSnapshot(existing),
        },
        (entityId) => this.loadCentralVendor(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`CentralVendor deleted (soft): id ${id}`);
      } else {
        logger.info(`CentralVendor delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting centralVendor with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: CentralVendorQueryOptions = {}): Promise<{
    data: CentralVendor[];
    pagination: CentralVendorListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'vendor_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await centralVendorRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active centralVendors:');
      throw error;
    }
  }

  async exportToExcel(options: CentralVendorExportOptions = {}): Promise<CentralVendorExportResult> {
    try {
      const filter: CentralVendorListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await centralVendorRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        vendor_name: record.vendorName,


        vendor_id: record.vendorId,


        contact_person: record.contactPerson,


        email: record.email,


        phone: record.phone,


        gst_number: record.gstNumber,


        bank_account: record.bankAccount,


        address: record.address,


        compliance_document: record.complianceDocument,


        contract_reference: record.contractReference,


        sku_mapping: record.skuMapping,


        status: record.status === CentralVendorStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'CentralVendors',
        columns: CENTRAL_VENDOR_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`CentralVendor export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('central-vendors-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting centralVendors to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<CentralVendor | null> {
    try {
      const existing = await centralVendorRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toCentralVendorStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await centralVendorRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`CentralVendor status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating centralVendor status with id ${id}:`);
      throw error;
    }
  }





  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(CENTRAL_VENDOR_IMPORT_COLUMNS, format, 'central-vendors');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, CENTRAL_VENDOR_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const vendor_name = String(row.vendor_name || '').trim();

        if (!vendor_name) {
          throw new Error('vendor_name is required');
        }


        const vendor_id = String(row.vendor_id || '').trim();

        if (!vendor_id) {
          throw new Error('vendor_id is required');
        }


        const contact_person = String(row.contact_person || '').trim();

        if (!contact_person) {
          throw new Error('contact_person is required');
        }


        const email = String(row.email || '').trim();

        if (!email) {
          throw new Error('email is required');
        }


        const phone = String(row.phone || '').trim();

        if (!phone) {
          throw new Error('phone is required');
        }


        const gst_number = String(row.gst_number || '').trim();

        if (!gst_number) {
          throw new Error('gst_number is required');
        }


        const bank_account = String(row.bank_account || '').trim();

        if (!bank_account) {
          throw new Error('bank_account is required');
        }


        const address = String(row.address || '').trim();

        if (!address) {
          throw new Error('address is required');
        }


        const compliance_document = String(row.compliance_document || '').trim();

        if (!compliance_document) {
          throw new Error('compliance_document is required');
        }


        const contract_reference = String(row.contract_reference || '').trim();

        if (!contract_reference) {
          throw new Error('contract_reference is required');
        }


        const sku_mapping = String(row.sku_mapping || '').trim();

        if (!sku_mapping) {
          throw new Error('sku_mapping is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;



        const payload = {

          vendor_name,

          vendor_id,

          contact_person,

          email,

          phone,

          gst_number,

          bank_account,

          address,

          compliance_document,

          contract_reference,

          sku_mapping,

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
      ApprovalEntityType.CENTRAL_VENDOR,
      'centralVendor',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.CENTRAL_VENDOR,
      'centralVendor',
      actor,
      reason
    );
  }
}

export default new CentralVendorService();
