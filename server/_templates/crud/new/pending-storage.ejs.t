---
to: src/application/approval/pending/<%= h.changeCase.kebab(name.replace(/-master$/, '')) %>-pending-storage.handler.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const statusEnum = pascalEntity + 'Status';
const approvalEntityType = h.changeCase.constantCase(entity);
const prismaDelegate = h.changeCase.camel(name);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const hasJsonFields = apiFields.some(field => {
  const [fieldName, fieldType] = field.split(':');
  return normalizeFieldType(fieldType, fieldName.trim()).includes('Prisma.InputJsonValue');
});
const requiredFields = apiFields.filter(f => {
  const [fieldName, fieldType = ''] = f.split(':');
  const fn = fieldName.trim();
  return !fieldType.trim().endsWith('?') && !isRelationId(fn, fieldType) && !fn.includes('description');
});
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
  if (raw === 'json') return 'Prisma.InputJsonValue | typeof Prisma.DbNull';
  return 'string';
}
function isNullableField(fieldName, fieldType) {
  return (fieldType || '').trim().endsWith('?') || isRelationId(fieldName, fieldType) || fieldName.includes('description') || fieldName.includes('address');
}
%>
import { <%= statusEnum %><%= hasJsonFields ? ', Prisma' : '' %> } from '@prisma/client';

import {
  ApprovalAction,
  ApprovalEntityType,
  RecordApprovalStatus,
} from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import prisma from '../../databases/prisma/prisma.client';
import type { EntityPendingStorageHandler } from './entity-pending-storage.types';

function isMissingRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}

<% if (hasJsonFields) { %>
function isJsonInputValue(value: unknown): value is Prisma.InputJsonValue {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return true;
  if (Array.isArray(value)) return value.every((item) => item === null || isJsonInputValue(item));
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).every((item) => item === null || isJsonInputValue(item));
  }
  return false;
}

function normalizeJsonInput(
  value: unknown,
  fieldName: string
): Prisma.InputJsonValue | typeof Prisma.DbNull | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.DbNull;
  if (!isJsonInputValue(value)) {
    throw new ApprovalError(`${fieldName} must contain valid JSON`);
  }
  return value;
}
<% } %>

type <%= pascalEntity %>ApprovalPayload = {
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const tsType = normalizeFieldType(fieldType, fn);
  const nullable = isNullableField(fn, fieldType);
%>
  <%= prismaField %>?: <%= tsType %><%= nullable && !tsType.includes('Prisma.DbNull') ? ' | null' : '' %>;
<% }) %>
};

function parse<%= pascalEntity %>Payload(data: Record<string, unknown>): <%= pascalEntity %>ApprovalPayload {
  return {
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const tsType = normalizeFieldType(field.split(':')[1], fn);
  if (tsType.includes('Prisma.InputJsonValue')) {
%>
    <%= prismaField %>: normalizeJsonInput(
      data.<%= fn %> !== undefined ? data.<%= fn %> : data.<%= prismaField %>,
      '<%= fn %>'
    ),
<%  } else if (isRelationId(fn, fieldType)) {
%>
    <%= prismaField %>:
      (data.<%= fn %> as number | null | undefined) ??
      (data.<%= prismaField %> as number | null | undefined),
<%  } else if (fn.includes('description') || fn.includes('address')) { %>
    <%= prismaField %>: (data.<%= fn %> as string | null | undefined) ?? (data.<%= prismaField %> as string | null | undefined) ?? undefined,
<%  } else { %>
    <%= prismaField %>: (data.<%= fn %> as <%= normalizeFieldType(field.split(':')[1], fn) %> | undefined) ?? (data.<%= prismaField %> as <%= normalizeFieldType(field.split(':')[1], fn) %> | undefined),
<%  }
}) %>
  };
}

class <%= pascalEntity %>PendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.<%= approvalEntityType %>;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parse<%= pascalEntity %>Payload(proposedData);
<% const reqChecks = requiredFields.map(f => {
  const prismaField = h.changeCase.camel(f.split(':')[0].trim());
  return `isMissingRequiredValue(payload.${prismaField})`;
}).join(' || '); %>
    if (<%= reqChecks %>) {
      throw new ApprovalError('<%= pascalEntity %> create payload is missing required fields');
    }

    const created = await prisma.<%= prismaDelegate %>.create({
      data: {
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const isCode = fn.includes('code');
%>
        <%= prismaField %>: <%= isCode ? `payload.${prismaField}!.toUpperCase()` : isRelationId(fn, fieldType) ? `payload.${prismaField} ?? null` : `payload.${prismaField}!` %>,
<% }) %>
        status: <%= statusEnum %>.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.<%= prismaDelegate %>.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageUpdate(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    _proposedData: Record<string, unknown>,
    requestId: number
  ): Promise<void> {
    await prisma.<%= prismaDelegate %>.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.<%= prismaDelegate %>.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async rollbackPending(
    entityId: number,
    action: ApprovalAction,
    tx?: ApprovalTransactionClient
  ): Promise<void> {
    const client = tx ?? prisma;

    if (action === ApprovalAction.CREATE) {
      await client.<%= prismaDelegate %>.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.<%= prismaDelegate %>.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.<%= prismaDelegate %>.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new <%= pascalEntity %>PendingStorageHandler();
