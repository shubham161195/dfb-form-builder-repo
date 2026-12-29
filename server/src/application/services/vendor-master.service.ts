import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { VendorMaster } from '@prisma/client';
import { VendorMasterStatus } from '@application/databases/prisma/sqlite-enums';
import { ApprovalAction, ApprovalEntityType, MenuRoute } from '@application/constants';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import {
  approveEntityApprovalRequest,
  rejectEntityApprovalRequest,
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
  submitEntityDeleteApproval,
} from '@application/helpers/approval.helper';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import approvalRequestRepository from '@repositories/approval-request.repository';
import { ApprovalError } from '@application/approval/approval.errors';
import { ConflictException, NotFoundException } from '@application/errors/exceptions';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toVendorMasterStatus } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  VENDOR_MASTER_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { VendorMasterListFilter } from '@repositories/vendor-master.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import vendorMasterRepository from '@repositories/vendor-master.repository';
import vendorAssignmentRepository, {
  type VendorAssignmentListFilter,
} from '@repositories/vendor-assignment.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';
import cassandraService from '@helpers/cassandra.helper';

export const VENDOR_MASTER_IMPORT_COLUMNS = [

  { key: 'name', sample: 'Sample' },

  { key: 'description', sample: 'Sample description' },

  { key: 'phone1', sample: '9876543210' },

  { key: 'phone2', sample: '9876543210' },

  { key: 'email', sample: 'sample@example.com' },

  { key: 'addess', sample: 'Sample' },

  { key: 'Note', sample: 'Sample' },

  { key: 'status', sample: 'active' },
];

interface VendorMasterQueryOptions {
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

type VendorMasterCreatePayload = {

  name: string;

  description?: string | null;

  phone1: string;

  phone2: string;

  email: string;

  addess: string;

  Note: string;

  status?: 'active' | 'inactive';
};

type VendorMasterUpdatePayload = Partial<VendorMasterCreatePayload>;

export interface VendorMasterListResult {
  data: VendorMaster[];
  pagination: PaginatedResult<VendorMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type VendorMasterMutationResult = ApprovalMutationResult<VendorMaster>;

export type VendorMasterExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';

  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface VendorMasterExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}


class VendorMasterService {
  private normalizeStatus(status?: string): VendorMasterStatus {
    return status?.toLowerCase() === 'inactive' ? VendorMasterStatus.INACTIVE : VendorMasterStatus.ACTIVE;
  }

  private buildCreatePayload(data: VendorMasterCreatePayload): Record<string, unknown> {
    return {

      name: data.name,

      description: data.description ?? null,

      phone1: data.phone1,

      phone2: data.phone2,

      email: data.email,

      addess: data.addess,

      note: data.Note,

      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: VendorMasterUpdatePayload): Record<string, unknown> {
    return {

      name: data.name !== undefined
        ? data.name
        : undefined,

      description: data.description !== undefined
        ? data.description
        : undefined,

      phone1: data.phone1 !== undefined
        ? data.phone1
        : undefined,

      phone2: data.phone2 !== undefined
        ? data.phone2
        : undefined,

      email: data.email !== undefined
        ? data.email
        : undefined,

      addess: data.addess !== undefined
        ? data.addess
        : undefined,

      note: data.Note !== undefined
        ? data.Note
        : undefined,

      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private vendorMasterToSnapshot(record: VendorMaster): Record<string, unknown> {
    return {

      name: record.name,

      description: record.description,

      phone1: record.phone1,

      phone2: record.phone2,

      email: record.email,

      addess: record.addess,

      note: record.note,

      status: record.status.toLowerCase(),
    };
  }

  private async loadVendorMaster(entityId: number): Promise<VendorMaster> {
    const record = await vendorMasterRepository.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`VendorMaster ${entityId} not found after approval`);
    }
    return record;
  }


  async create(data: VendorMasterCreatePayload, actor: ApprovalActor): Promise<VendorMasterMutationResult> {
    try {

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.VENDOR_MASTER,
          menuRoute: MenuRoute.VENDOR_MASTERS,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadVendorMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`VendorMaster created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`VendorMaster create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating vendor_master:');
      throw error;
    }
  }

  async assign(
    data: {
      sku?: Array<{ vendor_id: number; sku_id: number }>;
      material?: Array<{ vendor_id: number; material_id: number }>;
    },
    actor: ApprovalActor
  ): Promise<
    ApprovalMutationResult<{
      sku: Array<{ vendor_id: number; sku_id: number }>;
      material: Array<{ vendor_id: number; material_id: number }>;
      links_created: number;
    }>
  > {
    const sku = data.sku ?? [];
    const material = data.material ?? [];

    await this.assertNoDuplicateAssignmentPairs(sku, material);
    await this.assertAssignmentRefsExist(sku, material);
    await this.assertAssignmentPairsAvailable(sku, material);

    const proposedData = { sku, material };
    const submitResult = await approvalOrchestratorService.submit({
      entityType: ApprovalEntityType.VENDOR_ASSIGNMENT,
      action: ApprovalAction.CREATE,
      menuRoute: MenuRoute.VENDOR_MASTERS,
      actor,
      proposedData,
    });

    if (submitResult.autoApproved) {
      logger.info(
        `Vendor assignment applied: ${sku.length} sku, ${material.length} material by user ${actor.userId}`
      );
      return {
        kind: 'applied',
        data: {
          sku,
          material,
          links_created: sku.length + material.length,
        },
        approvalRequestId: submitResult.approvalRequestId,
        requestNo: submitResult.requestNo,
      };
    }

    logger.info(`Vendor assignment submitted for approval by user ${actor.userId}`);
    return {
      kind: 'pending',
      approvalRequestId: submitResult.approvalRequestId!,
      requestNo: submitResult.requestNo!,
      entityId: submitResult.entityId,
    };
  }

  async listAssignments(options: {
    page?: number;
    limit?: number;
    vendor_id?: number;
    sku_id?: number;
    material_id?: number;
  }): Promise<{
    sku: Awaited<ReturnType<typeof vendorAssignmentRepository.findAssignments>>['sku'];
    material: Awaited<ReturnType<typeof vendorAssignmentRepository.findAssignments>>['material'];
    pagination: ApiPaginationMeta;
  }> {
    const page = options.page ?? 1;
    const limit = options.limit ?? 10;
    const filter: VendorAssignmentListFilter = {
      vendor_id: options.vendor_id,
      sku_id: options.sku_id,
      material_id: options.material_id,
    };

    const [total, result] = await Promise.all([
      vendorAssignmentRepository.countAssignments(filter),
      vendorAssignmentRepository.findAssignments(page, limit, filter),
    ]);

    return {
      sku: result.sku,
      material: result.material,
      pagination: buildPaginationMeta(page, limit, total),
    };
  }

  async listActiveSkuAssignments(vendorId: number): Promise<{
    vendor_id: number;
    sku: Array<{ id: number; name: string }>;
  }> {
    await this.assertVendorExists(vendorId);
    const sku = await vendorAssignmentRepository.findActiveAssignedSkusByVendorId(vendorId);
    return { vendor_id: vendorId, sku };
  }

  async listActiveMaterialAssignments(vendorId: number): Promise<{
    vendor_id: number;
    material: Array<{ id: number; name: string }>;
  }> {
    await this.assertVendorExists(vendorId);
    const material = await vendorAssignmentRepository.findActiveAssignedMaterialsByVendorId(
      vendorId
    );
    return { vendor_id: vendorId, material };
  }

  private async assertVendorExists(vendorId: number): Promise<void> {
    const existingVendors = await vendorAssignmentRepository.findExistingVendorIds([vendorId]);
    if (!existingVendors.includes(vendorId)) {
      throw new NotFoundException(`Vendor with id ${vendorId} not found`);
    }
  }

  async updateAssignments(
    data: {
      sku?: Array<{ vendor_id: number; sku_id: number }>;
      material?: Array<{ vendor_id: number; material_id: number }>;
    },
    actor: ApprovalActor
  ): Promise<
    ApprovalMutationResult<{
      sku: Array<{ vendor_id: number; sku_id: number }>;
      material: Array<{ vendor_id: number; material_id: number }>;
      links_created: number;
    }>
  > {
    const sku = data.sku ?? [];
    const material = data.material ?? [];

    this.assertNoDuplicateAssignmentPairs(sku, material);
    await this.assertAssignmentRefsExist(sku, material);

    const vendorIds = [
      ...new Set([
        ...sku.map((pair) => pair.vendor_id),
        ...material.map((pair) => pair.vendor_id),
      ]),
    ];
    const previousData = await this.buildAssignmentSnapshot(vendorIds);
    const proposedData = { sku, material };

    const submitResult = await approvalOrchestratorService.submit({
      entityType: ApprovalEntityType.VENDOR_ASSIGNMENT,
      action: ApprovalAction.UPDATE,
      menuRoute: MenuRoute.VENDOR_MASTERS,
      actor,
      previousData,
      proposedData,
    });

    if (submitResult.autoApproved) {
      logger.info(
        `Vendor assignment updated: ${sku.length} sku, ${material.length} material by user ${actor.userId}`
      );
      return {
        kind: 'applied',
        data: {
          sku,
          material,
          links_created: sku.length + material.length,
        },
        approvalRequestId: submitResult.approvalRequestId,
        requestNo: submitResult.requestNo,
      };
    }

    logger.info(`Vendor assignment update submitted for approval by user ${actor.userId}`);
    return {
      kind: 'pending',
      approvalRequestId: submitResult.approvalRequestId!,
      requestNo: submitResult.requestNo!,
      entityId: submitResult.entityId,
    };
  }

  async approveAssignmentRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    await this.assertAssignmentApprovalRequest(requestId);
    return approvalOrchestratorService.approve(requestId, actor, comment);
  }

  async rejectAssignmentRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    await this.assertAssignmentApprovalRequest(requestId);
    return approvalOrchestratorService.reject(requestId, actor, reason);
  }

  private async buildAssignmentSnapshot(vendorIds: number[]) {
    const { sku, material } = await vendorAssignmentRepository.findAssignmentsByVendorIds(vendorIds);
    return {
      sku: sku.map((row) => ({ vendor_id: row.vendorId, sku_id: row.skuId })),
      material: material.map((row) => ({
        vendor_id: row.vendorId,
        material_id: row.materialId,
      })),
    };
  }

  private async assertAssignmentApprovalRequest(requestId: number) {
    if (!cassandraService.isCassandraEnabled()) {
      throw new ApprovalError(
        'Approval workflow is disabled. The SQLite store is not ready.',
        503
      );
    }
    const request = await approvalRequestRepository.findById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    if (request.entityType !== ApprovalEntityType.VENDOR_ASSIGNMENT) {
      throw new ApprovalError('This approval request is not for a vendor assignment', 400);
    }
    return request;
  }

  private async assertNoDuplicateAssignmentPairs(
    sku: Array<{ vendor_id: number; sku_id: number }>,
    material: Array<{ vendor_id: number; material_id: number }>
  ): Promise<void> {
    const skuKeys = new Set<string>();
    for (const pair of sku) {
      const key = `${pair.vendor_id}:${pair.sku_id}`;
      if (skuKeys.has(key)) {
        throw new ConflictException(
          `Duplicate vendor-SKU pair in request: vendor_id ${pair.vendor_id}, sku_id ${pair.sku_id}`
        );
      }
      skuKeys.add(key);
    }

    const materialKeys = new Set<string>();
    for (const pair of material) {
      const key = `${pair.vendor_id}:${pair.material_id}`;
      if (materialKeys.has(key)) {
        throw new ConflictException(
          `Duplicate vendor-material pair in request: vendor_id ${pair.vendor_id}, material_id ${pair.material_id}`
        );
      }
      materialKeys.add(key);
    }
  }

  private async assertAssignmentRefsExist(
    sku: Array<{ vendor_id: number; sku_id: number }>,
    material: Array<{ vendor_id: number; material_id: number }>
  ): Promise<void> {
    const vendorIds = [
      ...new Set([...sku.map((p) => p.vendor_id), ...material.map((p) => p.vendor_id)]),
    ];
    const skuIds = [...new Set(sku.map((p) => p.sku_id))];
    const materialIds = [...new Set(material.map((p) => p.material_id))];

    const [existingVendors, existingSkus, existingMaterials] = await Promise.all([
      vendorAssignmentRepository.findExistingVendorIds(vendorIds),
      vendorAssignmentRepository.findExistingSkuIds(skuIds),
      vendorAssignmentRepository.findExistingMaterialIds(materialIds),
    ]);

    const vendorSet = new Set(existingVendors);
    for (const id of vendorIds) {
      if (!vendorSet.has(id)) {
        throw new NotFoundException(`Vendor with id ${id} not found`);
      }
    }

    const skuSet = new Set(existingSkus);
    for (const id of skuIds) {
      if (!skuSet.has(id)) {
        throw new NotFoundException(`SKU with id ${id} not found`);
      }
    }

    const materialSet = new Set(existingMaterials);
    for (const id of materialIds) {
      if (!materialSet.has(id)) {
        throw new NotFoundException(`Material with id ${id} not found`);
      }
    }
  }

  private async assertAssignmentPairsAvailable(
    sku: Array<{ vendor_id: number; sku_id: number }>,
    material: Array<{ vendor_id: number; material_id: number }>
  ): Promise<void> {
    const [existingSku, existingMaterial] = await Promise.all([
      vendorAssignmentRepository.findExistingSkuPairs(sku),
      vendorAssignmentRepository.findExistingMaterialPairs(material),
    ]);

    if (existingSku.length > 0) {
      const first = existingSku[0];
      throw new ConflictException(
        `Vendor-SKU link already exists for vendor_id ${first.vendorId} and sku_id ${first.skuId}`
      );
    }

    if (existingMaterial.length > 0) {
      const first = existingMaterial[0];
      throw new ConflictException(
        `Vendor-material link already exists for vendor_id ${first.vendorId} and material_id ${first.materialId}`
      );
    }
  }

  private async assertVendorMenuApprovalRequest(requestId: number) {
    if (!cassandraService.isCassandraEnabled()) {
      throw new ApprovalError(
        'Approval workflow is disabled. The SQLite store is not ready.',
        503
      );
    }
    const request = await approvalRequestRepository.findById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    const allowed = new Set([
      ApprovalEntityType.VENDOR_MASTER,
      ApprovalEntityType.VENDOR_ASSIGNMENT,
    ]);
    if (!allowed.has(request.entityType as ApprovalEntityType)) {
      throw new ApprovalError('This approval request is not for a vendor_master', 400);
    }
    return request;
  }

  async findAll(options: VendorMasterQueryOptions = {}): Promise<VendorMasterListResult> {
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

      const { data, total } = await vendorMasterRepository.findWithPagination(page, limit, {
        search,
        status,

        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.VENDOR_MASTER,
        MenuRoute.VENDOR_MASTERS,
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
      logger.error({ error }, 'Error fetching vendor_masters:');
      throw error;
    }
  }

  async findById(id: number) {
    try {

      return vendorMasterRepository.findById(id);

    } catch (error) {
      logger.error({ error }, `Error fetching vendor_master with id ${id}:`);
      throw error;
    }
  }


  async update(
    id: number,
    data: VendorMasterUpdatePayload,
    actor: ApprovalActor
  ): Promise<VendorMasterMutationResult | null> {
    try {
      const existing = await vendorMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }


      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.VENDOR_MASTER,
          menuRoute: MenuRoute.VENDOR_MASTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.vendorMasterToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadVendorMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`VendorMaster updated: id ${id}`);
      } else {
        logger.info(`VendorMaster update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating vendor_master with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<VendorMasterMutationResult | null> {
    try {
      const existing = await vendorMasterRepository.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('VendorMaster is already deleted');
      }


      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.VENDOR_MASTER,
          menuRoute: MenuRoute.VENDOR_MASTERS,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.vendorMasterToSnapshot(existing),
        },
        (entityId) => this.loadVendorMaster(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`VendorMaster deleted (soft): id ${id}`);
      } else {
        logger.info(`VendorMaster delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting vendor_master with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: VendorMasterQueryOptions = {}): Promise<{
    data: VendorMasterListResult['data'];
    pagination: VendorMasterListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await vendorMasterRepository.findActive(page, limit, {
        search,
        sortBy,
        sortOrder,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error fetching active vendor_masters:');
      throw error;
    }
  }

  async exportToExcel(options: VendorMasterExportOptions = {}): Promise<VendorMasterExportResult> {
    try {
      const filter: VendorMasterListFilter = {
        search: options.search,
        status: options.status,

        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await vendorMasterRepository.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,

        name: record.name,


        description: record.description ?? "",


        phone1: record.phone1,


        phone2: record.phone2,


        email: record.email,


        addess: record.addess,


        Note: record.note,


        status: record.status === VendorMasterStatus.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Vendor_masters',
        columns: VENDOR_MASTER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`VendorMaster export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('vendor-masters-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting vendor_masters to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<VendorMaster | null> {
    try {
      const existing = await vendorMasterRepository.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = toVendorMasterStatus(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await vendorMasterRepository.update(id, {
        status: nextStatus,
      });

      logger.info(`VendorMaster status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating vendor_master status with id ${id}:`);
      throw error;
    }
  }




  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return vendorMasterRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking vendor_master name ${name}:`);
      throw error;
    }
  }


  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(VENDOR_MASTER_IMPORT_COLUMNS, format, 'vendor-masters');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, VENDOR_MASTER_IMPORT_COLUMNS.map(({ key }) => key));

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


        const description = String(row.description || '').trim() || null;


        const phone1 = String(row.phone1 || '').trim();
        if (!phone1) {
          throw new Error('phone1 is required');
        }


        const phone2 = String(row.phone2 || '').trim();
        if (!phone2) {
          throw new Error('phone2 is required');
        }


        const email = String(row.email || '').trim();

        if (!email) {
          throw new Error('email is required');
        }


        const addess = String(row.addess || '').trim();

        if (!addess) {
          throw new Error('addess is required');
        }


        const Note = String(row.Note || '').trim();

        if (!Note) {
          throw new Error('Note is required');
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

          description,

          phone1,

          phone2,

          email,

          addess,

          Note,

          status,
        };


        const existing = await vendorMasterRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`VendorMaster not found for update: ${name}`);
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
    const request = await this.assertVendorMenuApprovalRequest(requestId);
    if (request.entityType === ApprovalEntityType.VENDOR_ASSIGNMENT) {
      return approvalOrchestratorService.approve(requestId, actor, comment);
    }
    return approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.VENDOR_MASTER,
      'vendor_master',
      actor,
      comment
    );
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    const request = await this.assertVendorMenuApprovalRequest(requestId);
    if (request.entityType === ApprovalEntityType.VENDOR_ASSIGNMENT) {
      return approvalOrchestratorService.reject(requestId, actor, reason);
    }
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.VENDOR_MASTER,
      'vendor_master',
      actor,
      reason
    );
  }
}
export default new VendorMasterService();
