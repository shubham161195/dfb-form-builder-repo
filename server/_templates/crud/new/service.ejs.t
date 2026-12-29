---
to: src/application/services/<%= h.changeCase.kebab(name) %>.service.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const statusEnum = pascalEntity + 'Status';
const repoVar = h.changeCase.camel(entity) + 'Repository';
const approvalEntityType = h.changeCase.constantCase(entity);
const menuRouteKey = h.changeCase.constantCase(h.inflection.pluralize(entity));
const exportColumnsConst = approvalEntityType + '_EXPORT_COLUMNS';
const plural = h.inflection.pluralize(entity);
const pluralLabel = plural.charAt(0).toUpperCase() + plural.slice(1);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const defaultSort = apiFields.length > 0 ? apiFields[0].split(':')[0].trim() : 'id';
const hasCodeField = apiFields.some(f => f.split(':')[0].trim().includes('code'));
const hasNameField = apiFields.some(f => f.split(':')[0].trim() === 'name');
const hasParentId = apiFields.some(f => f.split(':')[0].trim() === 'parent_id');
const codeField = apiFields.find(f => f.split(':')[0].trim().includes('code'));
const uniqueFieldName = hasCodeField && codeField
  ? codeField.split(':')[0].trim()
  : hasNameField ? 'name' : null;
const findForImportMethod = hasCodeField ? 'findByCodeForImport' : hasNameField ? 'findByNameForImport' : null;
const importColumnsConst = approvalEntityType + '_IMPORT_COLUMNS';
const summaryFields = apiFields.filter(f => {
  const fn = f.split(':')[0].trim();
  return (fn.includes('name') || fn.includes('code')) && !fn.endsWith('_id');
}).slice(0, 2);
function isRelationId(fieldName, fieldType) {
  const fn = String(fieldName || '').trim();
  if (!fn.endsWith('_id') || ['parent_id', 'created_by', 'updated_by'].includes(fn)) return false;
  const raw = String(fieldType || '').trim().toLowerCase().replace(/\?$/, '');
  if (raw !== 'number' && raw !== 'numner') return false;
  const related = fn.slice(0, -3).replace(/_/g, '-');
  const self = String(name || '').replace(/-master$/, '');
  return related !== self;
}
function normalizeFieldType(fieldType, fieldName) {
  const raw = (fieldType || 'string').trim().toLowerCase().replace(/\?$/, '');
  if (/phone|mobile/.test(fieldName.toLowerCase())) return 'string';
  if (raw === 'number' || raw === 'numner') return 'number';
  if (raw === 'boolean') return 'boolean';
  if (raw === 'json') return 'json';
  return 'string';
}
function isImageField(fieldName) {
  return fieldName.trim().toLowerCase().startsWith('image');
}
function isOptionalApiField(fieldName, fieldType) {
  const type = normalizeFieldType(fieldType, fieldName);
  return (
    (fieldType || '').trim().endsWith('?') ||
    isRelationId(fieldName, fieldType) ||
    fieldName.includes('description') ||
    isImageField(fieldName) ||
    type === 'json'
  );
}
function importSample(fieldName, fieldType) {
  const type = normalizeFieldType(fieldType, fieldName);
  if (fieldName.includes('code')) return 'S001';
  if (fieldName.includes('email')) return 'sample@example.com';
  if (type === 'number') return '1';
  if (type === 'boolean') return 'true';
  if (type === 'json') return '{"key":"value"}';
  if (isImageField(fieldName)) return 'https://example.com/image.png';
  if (fieldName.includes('description')) return 'Sample description';
  if (fieldName === 'name' || fieldName.endsWith('_name')) return 'Sample';
  return 'Sample';
}
%>
import { logger } from '@config/logger';
import { formatDate } from '@application/helpers/date.helper';
import { <%= pascal %>, <%= statusEnum %>, Prisma } from '@prisma/client';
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
import { to<%= pascalEntity %>Status } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  <%= exportColumnsConst %>,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { <%= pascalEntity %>ListFilter } from '@repositories/<%= h.changeCase.kebab(entity) %>.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import <%= repoVar %> from '@repositories/<%= h.changeCase.kebab(entity) %>.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const <%= importColumnsConst %> = [
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
%>
  { key: '<%= fn %>', sample: '<%= importSample(fn, fieldType) %>' },
<% }) %>
  { key: 'status', sample: 'active' },
];

interface <%= pascal %>QueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive';
<% if (hasParentId) { %>
  parentId?: number | null;
<% } %>
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type <%= pascal %>CreatePayload = {
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const type = normalizeFieldType(fieldType, fn);
  const optional = isOptionalApiField(fn, fieldType);
  const tsType = type === 'json' ? 'Prisma.JsonValue' : type === 'number' ? 'number' : type === 'boolean' ? 'boolean' : 'string';
%>
  <%= fn %><%= optional ? '?' : '' %>: <%= tsType %><%= optional ? ' | null' : '' %>;
<% }) %>
  status?: 'active' | 'inactive';
};

type <%= pascal %>UpdatePayload = Partial<<%= pascal %>CreatePayload>;

export interface <%= pascalEntity %>ListResult {
  data: <%= pascal %>[];
  pagination: PaginatedResult<<%= pascal %>>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type <%= pascalEntity %>MutationResult = ApprovalMutationResult<<%= pascal %>>;

export type <%= pascalEntity %>ExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';
<% if (hasParentId) { %>
  parentId?: number;
<% } %>
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface <%= pascalEntity %>ExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}

<% if (hasParentId) { %>
interface <%= pascal %>TreeNode {
  id: number;
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const type = normalizeFieldType(fieldType, fn);
  const tsType = type === 'json' ? 'Prisma.JsonValue' : type === 'number' ? 'number' : type === 'boolean' ? 'boolean' : 'string';
%>
  <%= fn %>: <%= tsType %><%= isOptionalApiField(fn, fieldType) ? ' | null' : '' %>;
<% }) %>
  status: string;
  children?: <%= pascal %>TreeNode[];
}

function to<%= pascal %>TreeNode(record: <%= pascal %>): <%= pascal %>TreeNode {
  return {
    id: record.id,
<% apiFields.forEach(field => {
  const [fieldName] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
%>
    <%= fn %>: record.<%= prismaField %>,
<% }) %>
    status: record.status.toLowerCase(),
  };
}

function build<%= pascal %>Tree(records: <%= pascal %>[], parentId: number | null = null): <%= pascal %>TreeNode[] {
  return records
    .filter((record) => record.parentId === parentId)
    .map((record) => ({
      ...to<%= pascal %>TreeNode(record),
      children: build<%= pascal %>Tree(records, record.id),
    }));
}

<% } %>
class <%= pascal %>Service {
  private normalizeStatus(status?: string): <%= statusEnum %> {
    return status?.toLowerCase() === 'inactive' ? <%= statusEnum %>.INACTIVE : <%= statusEnum %>.ACTIVE;
  }

  private buildCreatePayload(data: <%= pascal %>CreatePayload): Record<string, unknown> {
    return {
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const isCode = fn.includes('code');
  const optional = isOptionalApiField(fn, fieldType);
%>
      <%= prismaField %>: <%= isCode ? `data.${fn}.toUpperCase()` : optional ? `data.${fn} ?? null` : `data.${fn}` %>,
<% }) %>
      status: this.normalizeStatus(data.status),
    };
  }

  private buildUpdatePayload(data: <%= pascal %>UpdatePayload): Record<string, unknown> {
    return {
<% apiFields.forEach(field => {
  const [fieldName] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const isCode = fn.includes('code');
%>
      <%= prismaField %>: data.<%= fn %> !== undefined
        ? <%= isCode ? `data.${fn}.toUpperCase()` : `data.${fn}` %>
        : undefined,
<% }) %>
      status: data.status ? this.normalizeStatus(data.status) : undefined,
    };
  }

  private <%= h.changeCase.camel(entity) %>ToSnapshot(record: <%= pascal %>): Record<string, unknown> {
    return {
<% apiFields.forEach(field => {
  const [fieldName] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
%>
      <%= prismaField %>: record.<%= prismaField %>,
<% }) %>
      status: record.status.toLowerCase(),
    };
  }

  private async load<%= pascalEntity %>(entityId: number): Promise<<%= pascal %>> {
    const record = await <%= repoVar %>.findByIdUnscoped(entityId);
    if (!record) {
      throw new Error(`<%= pascalEntity %> ${entityId} not found after approval`);
    }
    return record;
  }

<% if (hasParentId) { %>
  private async validateParent(parentId: number | null | undefined, recordId?: number): Promise<void> {
    if (parentId === undefined || parentId === null) {
      return;
    }

    if (recordId !== undefined && parentId === recordId) {
      throw new Error('<%= pascalEntity %> cannot be its own parent');
    }

    const parent = await <%= repoVar %>.findById(parentId);
    if (!parent) {
      throw new Error(`Parent <%= entity %> with id ${parentId} not found`);
    }

    if (recordId !== undefined) {
      const descendants = await this.getAllDescendantIds(recordId);
      if (descendants.includes(parentId)) {
        throw new Error('Cannot set a descendant as parent (circular reference)');
      }
    }
  }

  private async getAllDescendantIds(recordId: number): Promise<number[]> {
    const descendants: number[] = [];
    const children = await <%= repoVar %>.findChildren(recordId, false);

    for (const child of children) {
      descendants.push(child.id);
      descendants.push(...(await this.getAllDescendantIds(child.id)));
    }

    return descendants;
  }

<% } %>
  async create(data: <%= pascal %>CreatePayload, actor: ApprovalActor): Promise<<%= pascalEntity %>MutationResult> {
    try {
<% if (hasParentId) { %>
      await this.validateParent(data.parent_id ?? null);

<% } %>
      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.<%= approvalEntityType %>,
          menuRoute: MenuRoute.<%= menuRouteKey %>,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.load<%= pascalEntity %>(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`<%= pascalEntity %> created: id ${mutationResult.data.id}`);
      } else {
        logger.info(`<%= pascalEntity %> create submitted for approval by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating <%= entity %>:');
      throw error;
    }
  }

  async findAll(options: <%= pascal %>QueryOptions = {}): Promise<<%= pascalEntity %>ListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,
<% if (hasParentId) { %>
        parentId,
<% } %>
        sortBy = '<%= defaultSort %>',
        sortOrder = 'ASC',
        includeApproval = true,
      } = options;

      const { data, total } = await <%= repoVar %>.findWithPagination(page, limit, {
        search,
        status,
<% if (hasParentId) { %>
        parentId,
<% } %>
        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((record) => record.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.<%= approvalEntityType %>,
        MenuRoute.<%= menuRouteKey %>,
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
      logger.error({ error }, 'Error fetching <%= h.inflection.pluralize(entity) %>:');
      throw error;
    }
  }

  async findById(id: number) {
    try {
<% if (hasParentId) { %>
      return <%= repoVar %>.findWithHierarchy(id);
<% } else { %>
      return <%= repoVar %>.findById(id);
<% } %>
    } catch (error) {
      logger.error({ error }, `Error fetching <%= entity %> with id ${id}:`);
      throw error;
    }
  }

<% if (hasParentId) { %>
  async find<%= pascalEntity %>Tree(activeOnly = true): Promise<<%= pascal %>TreeNode[]> {
    try {
      const records = await <%= repoVar %>.findAllForTree(activeOnly);
      return build<%= pascal %>Tree(records);
    } catch (error) {
      logger.error({ error }, 'Error fetching <%= entity %> tree:');
      throw error;
    }
  }

  async findChildren(parentId: number, activeOnly = false): Promise<<%= pascal %>[]> {
    try {
      const parent = await <%= repoVar %>.findById(parentId);
      if (!parent) {
        throw new Error(`<%= pascalEntity %> with id ${parentId} not found`);
      }

      return <%= repoVar %>.findChildren(parentId, activeOnly);
    } catch (error) {
      logger.error({ error }, `Error fetching children for <%= entity %> ${parentId}:`);
      throw error;
    }
  }

  async findAllDescendants(parentId: number, activeOnly = false): Promise<<%= pascal %>[]> {
    try {
      const parent = await <%= repoVar %>.findById(parentId);
      if (!parent) {
        throw new Error(`<%= pascalEntity %> with id ${parentId} not found`);
      }

      const allRecords = await <%= repoVar %>.findAllForTree(activeOnly);
      const descendants: <%= pascal %>[] = [];

      const collectDescendants = (currentParentId: number) => {
        const children = allRecords.filter((record) => record.parentId === currentParentId);

        for (const child of children) {
          descendants.push(child);
          collectDescendants(child.id);
        }
      };

      collectDescendants(parentId);
      return descendants;
    } catch (error) {
      logger.error({ error }, `Error fetching descendants for <%= entity %> ${parentId}:`);
      throw error;
    }
  }

  async findRoot<%= h.changeCase.pascal(h.inflection.pluralize(entity)) %>(activeOnly = true): Promise<<%= pascal %>[]> {
    try {
      return <%= repoVar %>.findRootRecords(activeOnly);
    } catch (error) {
      logger.error({ error }, 'Error fetching root <%= h.inflection.pluralize(entity) %>:');
      throw error;
    }
  }

<% } %>
  async update(
    id: number,
    data: <%= pascal %>UpdatePayload,
    actor: ApprovalActor
  ): Promise<<%= pascalEntity %>MutationResult | null> {
    try {
      const existing = await <%= repoVar %>.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

<% if (hasParentId) { %>
      if (data.parent_id !== undefined) {
        await this.validateParent(data.parent_id, id);
      }

<% } %>
      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.<%= approvalEntityType %>,
          menuRoute: MenuRoute.<%= menuRouteKey %>,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.<%= h.changeCase.camel(entity) %>ToSnapshot(existing),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.load<%= pascalEntity %>(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`<%= pascalEntity %> updated: id ${id}`);
      } else {
        logger.info(`<%= pascalEntity %> update submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating <%= entity %> with id ${id}:`);
      throw error;
    }
  }

  async delete(id: number, actor: ApprovalActor): Promise<<%= pascalEntity %>MutationResult | null> {
    try {
      const existing = await <%= repoVar %>.findByIdUnscoped(id);
      if (!existing) {
        return null;
      }
      if (existing.deletedAt != null) {
        throw new Error('<%= pascalEntity %> is already deleted');
      }

<% if (hasParentId) { %>
      const hasChildren = await <%= repoVar %>.hasChildren(id);
      if (hasChildren) {
        throw new Error('Cannot delete <%= entity %> with children. Reassign or delete child <%= h.inflection.pluralize(entity) %> first.');
      }

<% } %>
      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.<%= approvalEntityType %>,
          menuRoute: MenuRoute.<%= menuRouteKey %>,
          actor,
          entityId: id,
          entityVersion: BigInt(existing.updatedAt),
          previousData: this.<%= h.changeCase.camel(entity) %>ToSnapshot(existing),
        },
        (entityId) => this.load<%= pascalEntity %>(entityId)
      );

      if (mutationResult.kind === 'applied') {
        logger.info(`<%= pascalEntity %> deleted (soft): id ${id}`);
      } else {
        logger.info(`<%= pascalEntity %> delete submitted for approval: id ${id} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting <%= entity %> with id ${id}:`);
      throw error;
    }
  }

  async findAllActive(options: <%= pascal %>QueryOptions = {}): Promise<{
    data: <%= pascal %>[];
    pagination: <%= pascalEntity %>ListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
<% if (hasParentId) { %>
        parentId,
<% } %>
        sortBy = '<%= defaultSort %>',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await <%= repoVar %>.findActive(page, limit, {
        search,
<% if (hasParentId) { %>
        parentId,
<% } %>
        sortBy,
        sortOrder,
      });

      return {
        data,
        pagination: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      logger.error({ error }, 'Error fetching active <%= h.inflection.pluralize(entity) %>:');
      throw error;
    }
  }

  async exportToExcel(options: <%= pascalEntity %>ExportOptions = {}): Promise<<%= pascalEntity %>ExportResult> {
    try {
      const filter: <%= pascalEntity %>ListFilter = {
        search: options.search,
        status: options.status,
<% if (hasParentId) { %>
        parentId: options.parentId,
<% } %>
        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
      };

      const records = await <%= repoVar %>.findForExport(filter);

      const rows = records.map((record) => ({
        id: record.id,
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const needsFallback = fn.includes('description') || isRelationId(fn, fieldType);
  if (needsFallback) { %>
        <%= fn %>: record.<%= prismaField %> ?? "",
<% } else { %>
        <%= fn %>: record.<%= prismaField %>,
<% } %>
<% }) %>
        status: record.status === <%= statusEnum %>.ACTIVE ? 'Active' : 'Inactive',
        created_at: formatDate(record.createdAt),
        updated_at: formatDate(record.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: '<%= pluralLabel %>',
        columns: <%= exportColumnsConst %>,
        rows,
      };

      const buffer = await generateExcelBuffer(payload);

      logger.info(`<%= pascalEntity %> export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('<%= h.changeCase.kebab(h.inflection.pluralize(entity)) %>-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting <%= h.inflection.pluralize(entity) %> to Excel:');
      throw error;
    }
  }

  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    userId?: number
  ): Promise<<%= pascal %> | null> {
    try {
      const existing = await <%= repoVar %>.findByIdIncludingInactive(id);
      if (!existing) {
        return null;
      }

      const nextStatus = to<%= pascalEntity %>Status(status);
      if (existing.status === nextStatus) {
        return existing;
      }

      const updated = await <%= repoVar %>.update(id, {
        status: nextStatus,
      });

      logger.info(`<%= pascalEntity %> status updated: id ${id} -> ${status} by user ${userId ?? 'system'}`);
      return updated;
    } catch (error) {
      logger.error({ error }, `Error updating <%= entity %> status with id ${id}:`);
      throw error;
    }
  }

<% if (hasCodeField) { %>
  async isCodeExists(code: string, excludeId?: number): Promise<boolean> {
    try {
      return <%= repoVar %>.codeExists(code.toUpperCase(), excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking <%= entity %> code ${code}:`);
      throw error;
    }
  }
<% } %>

<% if (hasNameField && !hasCodeField) { %>
  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return <%= repoVar %>.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking <%= entity %> name ${name}:`);
      throw error;
    }
  }
<% } %>

  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(<%= importColumnsConst %>, format, '<%= h.changeCase.kebab(plural) %>');
  }

  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, <%= importColumnsConst %>.map(({ key }) => key));

    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      const rowNum = index + 1;
      try {
        const row = rows[index];
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const type = normalizeFieldType(fieldType, fn);
  const optional = isRelationId(fn, fieldType) || fn.includes('description');
  if (type === 'number') {
%>
        const <%= fn %>Raw = String(row.<%= fn %> || '').trim();
        const <%= fn %> = <%= fn %>Raw === '' ? null : Number(<%= fn %>Raw);
        if (<%= fn %>Raw !== '' && Number.isNaN(<%= fn %>)) {
          throw new Error('<%= fn %> must be a number');
        }
<% if (!optional) { %>
        if (<%= fn %> === null) {
          throw new Error('<%= fn %> is required');
        }
<% } %>
<% } else if (type === 'boolean') { %>
        const <%= fn %>Raw = String(row.<%= fn %> || '').trim().toLowerCase();
        const <%= fn %> = ['true', '1', 'yes', 'y'].includes(<%= fn %>Raw);
<% if (!optional) { %>
        if (!<%= fn %>Raw) {
          throw new Error('<%= fn %> is required');
        }
<% } %>
<% } else if (fn.includes('code')) { %>
        const <%= fn %> = String(row.<%= fn %> || '').trim().toUpperCase();
<% if (!optional) { %>
        if (!<%= fn %>) {
          throw new Error('<%= fn %> is required');
        }
<% } %>
<% } else { %>
        const <%= fn %> = String(row.<%= fn %> || '').trim()<%= optional ? ' || null' : '' %>;
<% if (!optional) { %>
        if (!<%= fn %>) {
          throw new Error('<%= fn %> is required');
        }
<% } %>
<% }
}); %>
        const statusRaw = String(row.status || 'active').trim().toLowerCase();
        const status = statusRaw === 'inactive' ? 'inactive' as const : 'active' as const;

<% if (uniqueFieldName) { %>
        const upsertKey = String(<%= uniqueFieldName %>).trim()<%= hasCodeField ? '' : '.toLowerCase()' %>;
        if (seen.has(upsertKey)) {
          throw new Error(`Duplicate <%= uniqueFieldName %> in file: ${<%= uniqueFieldName %>}`);
        }
        seen.add(upsertKey);
<% } %>

        const payload = {
<% apiFields.forEach(field => {
  const fn = field.split(':')[0].trim();
%>
          <%= fn %>,
<% }) %>
          status,
        };

<% if (findForImportMethod && uniqueFieldName) { %>
        const existing = await <%= repoVar %>.<%= findForImportMethod %>(<%= uniqueFieldName %>);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) {
          throw new Error(`<%= pascalEntity %> not found for update: ${<%= uniqueFieldName %>}`);
        }
        if (mutation.kind === 'pending') {
          result.pending += 1;
        } else if (existing) {
          result.updated += 1;
        } else {
          result.created += 1;
        }
<% } else { %>
        const mutation = await this.create(payload, actor);
        if (mutation.kind === 'pending') {
          result.pending += 1;
        } else {
          result.created += 1;
        }
<% } %>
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
      ApprovalEntityType.<%= approvalEntityType %>,
      '<%= entity %>',
      actor,
      comment
    );

    return request;
  }

  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    return rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.<%= approvalEntityType %>,
      '<%= entity %>',
      actor,
      reason
    );
  }
}

export default new <%= pascal %>Service();
