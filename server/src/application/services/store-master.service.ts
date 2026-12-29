
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { resolveFormValues } from '@application/helpers/form-values.helper';
import { StoreMaster, Prisma } from '@prisma/client';
import { StoreMasterStatus } from '@application/databases/prisma/sqlite-enums';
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
import { toStoreMasterStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  STORE_MASTER_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { StoreMasterListFilter } from '@repositories/store-master.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import storeMasterRepository from '@repositories/store-master.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const STORE_MASTER_IMPORT_COLUMNS = [

  { key: 'store_type', sample: 'Sample' },

  { key: 'store_id', sample: 'ST001' },

  { key: 'store_name', sample: 'Sample' },

  { key: 'store_owner_name', sample: 'Sample' },

  { key: 'bl_code', sample: 'S001' },

  { key: 'email', sample: 'sample@example.com' },

  { key: 'phone', sample: 'Sample' },

  { key: 'time_zone', sample: 'Sample' },

  { key: 'store_format', sample: 'Sample' },

  { key: 'opening_time', sample: 'Sample' },

  { key: 'closing_time', sample: 'Sample' },

  { key: 'gst_number', sample: 'Sample' },

  { key: 'fssai_number', sample: 'Sample' },

  { key: 'fssai_document', sample: 'Sample' },

  { key: 'compliance_documents', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'pincode', sample: 'S001' },

  { key: 'state', sample: 'Sample' },

  { key: 'district', sample: 'Sample' },

  { key: 'city', sample: 'Sample' },

  { key: 'address', sample: 'Sample' },

  { key: 'pricing_group', sample: 'Sample' },

  { key: 'loyalty_eligibility', sample: 'Sample' },

  { key: 'allowed_devices', sample: '{&#34;key&#34;:&#34;value&#34;}' },

  { key: 'central_supplier', sample: 'Sample' },

  { key: 'local_inventory_list', sample: 'Sample' },

  { key: 'deactivation_document', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface StoreMasterQueryOptions {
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

function locationStoreKey(idValue: unknown, nameValue: unknown): string {
  const raw = idValue ?? nameValue;
  return raw == null ? '' : String(raw).trim();
}

type StoreMasterCreatePayload = {

  store_type: string;

  store_id: string;

  store_name: string;

  store_owner_name: string;

  bl_code: string;

  email: string;

  phone: string;

  time_zone: string;

  store_format: string;

  opening_time: string;

  closing_time: string;

  gst_number: string;

  fssai_number: string;

  fssai_document: string;

  compliance_documents?: Prisma.JsonValue | null;

  pincode: string;

  state: string;

  state_id?: string | null;

  district: string;

  district_id?: string | null;

  city: string;

  city_id?: string | null;

  address: string;

  pricing_group: string;

  loyalty_eligibility: string;

  allowed_devices?: Prisma.JsonValue | null;

  central_supplier: string;

  local_inventory_list: string;

  deactivation_document: string;

  status?: 'active' | 'inactive';
};

type StoreMasterUpdatePayload = Partial<StoreMasterCreatePayload>;

export interface StoreMasterListResult {
  data: StoreMaster[];
  pagination: PaginatedResult<StoreMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type StoreMasterMutationResult = ApprovalMutationResult<StoreMaster>;

export type StoreMasterExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface StoreMasterExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class StoreMasterService {
  private normalizeStatus(status?: string): StoreMasterStatus {
    return status?.toLowerCase() === 'inactive' ? StoreMasterStatus.INACTIVE : StoreMasterStatus.ACTIVE;
  }

  private buildCreatePayload(data: StoreMasterCreatePayload): Record<string, unknown> {
    return {

      storeType: data.store_type,

      storeId: data.store_id,

      storeName: data.store_name,

      storeOwnerName: data.store_owner_name,

      blCode: data.bl_code.toUpperCase(),

      email: data.email,

      phone: data.phone,

      timeZone: data.time_zone,

      storeFormat: data.store_format,

      openingTime: data.opening_time,

      closingTime: data.closing_time,

      gstNumber: data.gst_number,

      fssaiNumber: data.fssai_number,

      fssaiDocument: data.fssai_document,

      complianceDocuments: data.compliance_documents ?? null,

      pincode: data.pincode.toUpperCase(),

      state: locationStoreKey(data.state_id, data.state),

      district: locationStoreKey(data.district_id, data.district),

      city: locationStoreKey(data.city_id, data.city),

      formValues: resolveFormValues(data),

      address: data.address,

      pricingGroup: data.pricing_group,

      loyaltyEligibility: data.loyalty_eligibility,

      allowedDevices: data.allowed_devices ?? null,

      centralSupplier: data.central_supplier,

      localInventoryList: data.local_inventory_list,

      deactivationDocument: data.deactivation_document,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: StoreMasterUpdatePayload): Record<string, unknown> {
    return {

      storeType: data.store_type !== undefined
        ? data.store_type
        : undefined,

      storeId: data.store_id !== undefined
        ? data.store_id
        : undefined,

      storeName: data.store_name !== undefined
        ? data.store_name
        : undefined,

      storeOwnerName: data.store_owner_name !== undefined
        ? data.store_owner_name
        : undefined,

      blCode: data.bl_code !== undefined
        ? data.bl_code.toUpperCase()
        : undefined,

      email: data.email !== undefined
        ? data.email
        : undefined,

      phone: data.phone !== undefined
        ? data.phone
        : undefined,

      timeZone: data.time_zone !== undefined
        ? data.time_zone
        : undefined,

      storeFormat: data.store_format !== undefined
        ? data.store_format
        : undefined,

      openingTime: data.opening_time !== undefined
        ? data.opening_time
        : undefined,

      closingTime: data.closing_time !== undefined
        ? data.closing_time
        : undefined,

      gstNumber: data.gst_number !== undefined
        ? data.gst_number
        : undefined,

      fssaiNumber: data.fssai_number !== undefined
        ? data.fssai_number
        : undefined,

      fssaiDocument: data.fssai_document !== undefined
        ? data.fssai_document
        : undefined,

      complianceDocuments: data.compliance_documents !== undefined
        ? data.compliance_documents
        : undefined,

      pincode: data.pincode !== undefined
        ? data.pincode.toUpperCase()
        : undefined,

      state: data.state_id !== undefined || data.state !== undefined
        ? locationStoreKey(data.state_id, data.state)
        : undefined,

      district: data.district_id !== undefined || data.district !== undefined
        ? locationStoreKey(data.district_id, data.district)
        : undefined,

      city: data.city_id !== undefined || data.city !== undefined
        ? locationStoreKey(data.city_id, data.city)
        : undefined,

      formValues: resolveFormValues(data),

      address: data.address !== undefined
        ? data.address
        : undefined,

      pricingGroup: data.pricing_group !== undefined
        ? data.pricing_group
        : undefined,

      loyaltyEligibility: data.loyalty_eligibility !== undefined
        ? data.loyalty_eligibility
        : undefined,

      allowedDevices: data.allowed_devices !== undefined
        ? data.allowed_devices
        : undefined,

      centralSupplier: data.central_supplier !== undefined
        ? data.central_supplier
        : undefined,

      localInventoryList: data.local_inventory_list !== undefined
        ? data.local_inventory_list
        : undefined,

      deactivationDocument: data.deactivation_document !== undefined
        ? data.deactivation_document
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private storeMasterToSnapshot(record: StoreMaster): Record<string, unknown> {
    return {

      storeType: record.storeType,

      storeId: record.storeId,

      storeName: record.storeName,

      storeOwnerName: record.storeOwnerName,

      blCode: record.blCode,

      email: record.email,

      phone: record.phone,

      timeZone: record.timeZone,

      storeFormat: record.storeFormat,

      openingTime: record.openingTime,

      closingTime: record.closingTime,

      gstNumber: record.gstNumber,

      fssaiNumber: record.fssaiNumber,

      fssaiDocument: record.fssaiDocument,

      complianceDocuments: record.complianceDocuments,

      pincode: record.pincode,

      state: record.state,

      district: record.district,

      city: record.city,

      formValues: (record as { formValues?: Prisma.JsonValue | null }).formValues,

      address: record.address,

      pricingGroup: record.pricingGroup,

      loyaltyEligibility: record.loyaltyEligibility,

      allowedDevices: record.allowedDevices,

      centralSupplier: record.centralSupplier,

      localInventoryList: record.localInventoryList,

      deactivationDocument: record.deactivationDocument,

      status: record.status.toLowerCase(),
    };
  }

  private async loadStoreMaster(entityId: number): Promise<StoreMaster> {
    const record = await storeMasterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`StoreMaster ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: StoreMasterCreatePayload, actor: ApprovalActor): Promise<StoreMasterMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.STORE_MASTER,
          menuRoute: MenuRoute.STORE_MASTERS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadStoreMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreMaster created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`StoreMaster create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating storeMaster:');
      throw error;
    }
  }

  async findAll(options: StoreMasterQueryOptions = {}): Promise<StoreMasterListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,

        sortBy = 'store_type',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await storeMasterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.STORE_MASTER,
        MenuRoute.STORE_MASTERS,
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
      logger.error({ error }, 'Error fetching storeMasters:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return storeMasterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching storeMaster with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: StoreMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<StoreMasterMutationResult | null> {
    try {
      const existing = await storeMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.STORE_MASTER,
          menuRoute: MenuRoute.STORE_MASTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeMasterToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadStoreMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreMaster updated: id ${id}`);
      } else {
        logger.info(`StoreMaster update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating storeMaster with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<StoreMasterMutationResult | null> {
    try {
      const existing = await storeMasterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('StoreMaster is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.STORE_MASTER,
          menuRoute: MenuRoute.STORE_MASTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.storeMasterToSnapshot(existing),
        },
        (entityId) => this.loadStoreMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`StoreMaster deleted (soft): id ${id}`);
      } else {
        logger.info(`StoreMaster delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting storeMaster with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: StoreMasterQueryOptions = {}): Promise<{
    data: StoreMaster[];
    pagination: StoreMasterListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,

        sortBy = 'store_type',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await storeMasterRepository.findActive(page, limit, {
        search,

        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active storeMasters:');
      throw error;
    }
  }

  async exportToExcel(options: StoreMasterExportOptions = {}): Promise<StoreMasterExportResult> {
    try {
      const filter: StoreMasterListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await storeMasterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        store_type: record.storeType,


        store_id: record.storeId,


        store_name: record.storeName,


        store_owner_name: record.storeOwnerName,


        bl_code: record.blCode,


        email: record.email,


        phone: record.phone,


        time_zone: record.timeZone,


        store_format: record.storeFormat,


        opening_time: record.openingTime,


        closing_time: record.closingTime,


        gst_number: record.gstNumber,


        fssai_number: record.fssaiNumber,


        fssai_document: record.fssaiDocument,


        compliance_documents: record.complianceDocuments,


        pincode: record.pincode,


        state: record.state,


        district: record.district,


        city: record.city,


        address: record.address,


        pricing_group: record.pricingGroup,


        loyalty_eligibility: record.loyaltyEligibility,


        allowed_devices: record.allowedDevices,


        central_supplier: record.centralSupplier,


        local_inventory_list: record.localInventoryList,


        deactivation_document: record.deactivationDocument,


        status: record.status === StoreMasterStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'StoreMasters',
        columns: STORE_MASTER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`StoreMaster export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('store-masters-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting storeMasters to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<StoreMaster | null> {
    try {
      const existing = await storeMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toStoreMasterStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await storeMasterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`StoreMaster status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating storeMaster status with id ${id}:`);
      throw error;
    }
  }


  async isCodeExists(code: string, excludeId?: number): Promise<boolean> {
    try {
      return storeMasterRepository.codeExists(code.toUpperCase(), excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking storeMaster code ${code}:`);
      throw error;
    }
  }




  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(STORE_MASTER_IMPORT_COLUMNS, format, 'store-masters');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, STORE_MASTER_IMPORT_COLUMNS.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];

        const store_type = String(row.store_type || '').trim();

        if (!store_type) {
          throw new Error('store_type is required');
        }


        const store_id = String(row.store_id || '').trim();
        if (!store_id) {
          throw new Error('store_id is required');
        }


        const store_name = String(row.store_name || '').trim();

        if (!store_name) {
          throw new Error('store_name is required');
        }


        const store_owner_name = String(row.store_owner_name || '').trim();

        if (!store_owner_name) {
          throw new Error('store_owner_name is required');
        }


        const bl_code = String(row.bl_code || '').trim().toUpperCase();

        if (!bl_code) {
          throw new Error('bl_code is required');
        }


        const email = String(row.email || '').trim();

        if (!email) {
          throw new Error('email is required');
        }


        const phone = String(row.phone || '').trim();

        if (!phone) {
          throw new Error('phone is required');
        }


        const time_zone = String(row.time_zone || '').trim();

        if (!time_zone) {
          throw new Error('time_zone is required');
        }


        const store_format = String(row.store_format || '').trim();

        if (!store_format) {
          throw new Error('store_format is required');
        }


        const opening_time = String(row.opening_time || '').trim();

        if (!opening_time) {
          throw new Error('opening_time is required');
        }


        const closing_time = String(row.closing_time || '').trim();

        if (!closing_time) {
          throw new Error('closing_time is required');
        }


        const gst_number = String(row.gst_number || '').trim();

        if (!gst_number) {
          throw new Error('gst_number is required');
        }


        const fssai_number = String(row.fssai_number || '').trim();

        if (!fssai_number) {
          throw new Error('fssai_number is required');
        }


        const fssai_document = String(row.fssai_document || '').trim();

        if (!fssai_document) {
          throw new Error('fssai_document is required');
        }


        const compliance_documents = String(row.compliance_documents || '').trim();

        if (!compliance_documents) {
          throw new Error('compliance_documents is required');
        }


        const pincode = String(row.pincode || '').trim().toUpperCase();

        if (!pincode) {
          throw new Error('pincode is required');
        }


        const state = String(row.state || '').trim();

        if (!state) {
          throw new Error('state is required');
        }


        const district = String(row.district || '').trim();

        if (!district) {
          throw new Error('district is required');
        }


        const city = String(row.city || '').trim();

        if (!city) {
          throw new Error('city is required');
        }


        const address = String(row.address || '').trim();

        if (!address) {
          throw new Error('address is required');
        }


        const pricing_group = String(row.pricing_group || '').trim();

        if (!pricing_group) {
          throw new Error('pricing_group is required');
        }


        const loyalty_eligibility = String(row.loyalty_eligibility || '').trim();

        if (!loyalty_eligibility) {
          throw new Error('loyalty_eligibility is required');
        }


        const allowed_devices = String(row.allowed_devices || '').trim();

        if (!allowed_devices) {
          throw new Error('allowed_devices is required');
        }


        const central_supplier = String(row.central_supplier || '').trim();

        if (!central_supplier) {
          throw new Error('central_supplier is required');
        }


        const local_inventory_list = String(row.local_inventory_list || '').trim();

        if (!local_inventory_list) {
          throw new Error('local_inventory_list is required');
        }


        const deactivation_document = String(row.deactivation_document || '').trim();

        if (!deactivation_document) {
          throw new Error('deactivation_document is required');
        }


        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;


        const upsertKey = String(bl_code).trim();
        if (seen.has(upsertKey)) {
          throw new Error(`Duplicate bl_code in file: ${bl_code}`);
        }
        seen.add(upsertKey);


        const payload = {

          store_type,

          store_id,

          store_name,

          store_owner_name,

          bl_code,

          email,

          phone,

          time_zone,

          store_format,

          opening_time,

          closing_time,

          gst_number,

          fssai_number,

          fssai_document,

          compliance_documents,

          pincode,

          state,

          district,

          city,

          address,

          pricing_group,

          loyalty_eligibility,

          allowed_devices,

          central_supplier,

          local_inventory_list,

          deactivation_document,

          status,
        };


        const existing = await storeMasterRepository.findByCodeForImport(bl_code);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`StoreMaster not found for update: ${bl_code}`);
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
      ApprovalEntityType.STORE_MASTER,
      'storeMaster',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.STORE_MASTER,
      'storeMaster',
      actor,
      reason
    );
  }
}

export default new StoreMasterService();
