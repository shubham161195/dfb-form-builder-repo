---
to: src/application/dtos/<%= h.changeCase.kebab(name.replace(/-master$/, '')) %>.dto.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const statusEnum = pascalEntity + 'Status';
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const hasParentId = apiFields.some(f => f.split(':')[0].trim() === 'parent_id');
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
const fkFields = apiFields
  .map(f => {
    const parts = f.split(':');
    return { fn: parts[0].trim(), fieldType: parts[1] };
  })
  .filter(({ fn, fieldType }) => isRelationId(fn, fieldType))
  .map(({ fn }) => {
    const relatedEntity = fn.replace(/_id$/, ''); // state
    const camel = h.changeCase.camel(relatedEntity); // state
    const prismaField = h.changeCase.camel(fn); // stateId
    return { fn, relatedEntity, camel, prismaField };
  });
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
function tsTypeForField(fieldType, fieldName) {
  const type = normalizeFieldType(fieldType, fieldName);
  if (type === 'number') return 'number';
  if (type === 'boolean') return 'boolean';
  if (type === 'json') return 'Prisma.JsonValue';
  return 'string';
}
%>
import type { <%= pascal %>, <%= statusEnum %>, Prisma } from '@prisma/client';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: <%= statusEnum %>): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * <%= pascalEntity %> Response DTO
 */
export class <%= pascalEntity %>ResponseDTO {
  id: number;
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const tsType = tsTypeForField(fieldType, fn);
  if (fn === 'status') return;
%>
  <%= fn %>: <%= tsType %><%= isOptionalApiField(fn, fieldType) ? ' | null' : '' %>;
<% }) %>
<% fkFields.forEach(fk => { %>
  <%= fk.camel %>: {
    id: number;
    <%= fk.relatedEntity %>_name?: string;
    <%= fk.relatedEntity %>_code?: string;
  } | null;
<% }) %>
  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: <%= pascal %>, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;
<% apiFields.forEach(field => {
  const [fieldName] = field.split(':');
  const fn = fieldName.trim();
  if (fn === 'status') return;
  const prismaField = h.changeCase.camel(fn);
%>
    this.<%= fn %> = record.<%= prismaField %>;
<% }) %>
<% fkFields.forEach(fk => { %>
    const _<%= fk.camel %> = (record as any).<%= fk.camel %>;
    this.<%= fk.camel %> = _<%= fk.camel %>
      ? {
          id: _<%= fk.camel %>.id,
          // ***** Start Form Builder Testing *****
          <%= fk.relatedEntity %>_name: _<%= fk.camel %>.<%= h.changeCase.camel(fk.relatedEntity + '_name') %> ?? _<%= fk.camel %>.name,
          <%= fk.relatedEntity %>_code: _<%= fk.camel %>.<%= h.changeCase.camel(fk.relatedEntity + '_code') %>,
          // **** End Form Builder Testing ****
        }
      : null;
<% }) %>
    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(
    record: <%= pascal %>,
    pendingApproval?: PendingApprovalRowSource | null
  ): <%= pascalEntity %>ResponseDTO {
    return new <%= pascalEntity %>ResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: <%= pascal %>[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): <%= pascalEntity %>ResponseDTO[] {
    return records.map((record) =>
      <%= pascalEntity %>ResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): <%= pascalEntity %>ResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  if (fn === 'status') return;
  const prismaField = h.changeCase.camel(fn);
  const type = normalizeFieldType(fieldType, fn);
  if (type === 'number') {
%>
      <%= prismaField %>: Number(proposed.<%= fn %> ?? proposed.<%= prismaField %> ?? 0),
<%  } else if (type === 'boolean') { %>
      <%= prismaField %>: (proposed.<%= fn %> as boolean | undefined) ?? proposed.<%= prismaField %> === true,
<%  } else if (type === 'json') { %>
      <%= prismaField %>: (proposed.<%= fn %> as Prisma.JsonValue | null) ?? (proposed.<%= prismaField %> as Prisma.JsonValue | null) ?? null,
<%  } else if (isOptionalApiField(fn, fieldType)) { %>
      <%= prismaField %>: (proposed.<%= fn %> as string | null) ?? (proposed.<%= prismaField %> as string | null) ?? null,
<%  } else { %>
      <%= prismaField %>: String(proposed.<%= fn %> ?? proposed.<%= prismaField %> ?? ''),
<%  }
}) %>
      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as <%= pascal %>;

    return <%= pascalEntity %>ResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: <%= pascal %>[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): <%= pascalEntity %>ResponseDTO[] {
    return [
      ...<%= pascalEntity %>ResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(<%= pascalEntity %>ResponseDTO.fromPendingCreate),
    ];
  }
}

export class <%= pascalEntity %>SummaryDTO {
  id: number;
<% summaryFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const tsType = tsTypeForField(fieldType, fn);
%>
  <%= fn %>: <%= tsType %>;
<% }) %>

  constructor(record: <%= pascal %>) {
    this.id = record.id;
<% summaryFields.forEach(field => {
  const [fieldName] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
%>
    this.<%= fn %> = record.<%= prismaField %>;
<% }) %>
  }

  static fromModel(record: <%= pascal %>): <%= pascalEntity %>SummaryDTO {
    return new <%= pascalEntity %>SummaryDTO(record);
  }

  static fromModels(records: <%= pascal %>[]): <%= pascalEntity %>SummaryDTO[] {
    return records.map((record) => <%= pascalEntity %>SummaryDTO.fromModel(record));
  }
}
<% if (hasParentId) { %>

export type <%= pascalEntity %>TreeInput = {
  id: number;
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const tsType = tsTypeForField(fieldType, fn);
%>
  <%= fn %>: <%= tsType %><%= isOptionalApiField(fn, fieldType) ? ' | null' : '' %>;
<% }) %>
  status: string;
  children?: <%= pascalEntity %>TreeInput[];
};

/**
 * <%= pascalEntity %> Tree DTO
 */
export class <%= pascalEntity %>TreeDTO {
  id: number;
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const tsType = tsTypeForField(fieldType, fn);
%>
  <%= fn %>: <%= tsType %><%= isOptionalApiField(fn, fieldType) ? ' | null' : '' %>;
<% }) %>
  status: string;
  children: <%= pascalEntity %>TreeDTO[];

  constructor(node: <%= pascalEntity %>TreeInput) {
    this.id = node.id;
<% apiFields.forEach(field => {
  const [fieldName] = field.split(':');
  const fn = fieldName.trim();
%>
    this.<%= fn %> = node.<%= fn %>;
<% }) %>
    this.status = node.status;
    this.children = (node.children ?? []).map((child) => <%= pascalEntity %>TreeDTO.fromTreeNode(child));
  }

  static fromTreeNode(node: <%= pascalEntity %>TreeInput): <%= pascalEntity %>TreeDTO {
    return new <%= pascalEntity %>TreeDTO(node);
  }

  static fromTreeNodes(nodes: <%= pascalEntity %>TreeInput[]): <%= pascalEntity %>TreeDTO[] {
    return nodes.map((node) => <%= pascalEntity %>TreeDTO.fromTreeNode(node));
  }
}
<% } %>
