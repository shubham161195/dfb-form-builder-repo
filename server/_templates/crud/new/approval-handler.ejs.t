---
to: src/application/approval/handlers/<%= h.changeCase.kebab(name.replace(/-master$/, '')) %>-approval-apply.handler.ts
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
  return (fieldType || '').trim().endsWith('?') || isRelationId(fieldName, fieldType) || fieldName.includes('description');
}
function emailValueExpr(prismaField, nullable) {
  return nullable
    ? `payload.${prismaField}?.toLowerCase() ?? null`
    : `payload.${prismaField}!.toLowerCase()`;
}
function isEmailField(fieldName) {
  return fieldName.trim().toLowerCase().includes('email');
}
%>
import { <%= statusEnum %>, Prisma } from '@prisma/client';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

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
  status?: string;
};

function normalizeStatus(status?: string): <%= statusEnum %> {
  return status?.toLowerCase() === 'inactive' ? <%= statusEnum %>.INACTIVE : <%= statusEnum %>.ACTIVE;
}

/**
 * Applies approved <%= pascalEntity %> mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class <%= pascalEntity %>ApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.<%= approvalEntityType %>;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('<%= pascalEntity %> approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): <%= pascalEntity %>ApprovalPayload {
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
<%  } else if (fn === prismaField) { %>
      <%= prismaField %>: data.<%= prismaField %> as <%= tsType %> | undefined,
<%  } else { %>
      <%= prismaField %>: (data.<%= fn %> as <%= tsType %> | undefined) ?? (data.<%= prismaField %> as <%= tsType %> | undefined),
<%  }
}) %>
      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);
<% if (requiredFields.length > 0) {
  const reqChecks = requiredFields.map(f => {
    const prismaField = h.changeCase.camel(f.split(':')[0].trim());
    return `isMissingRequiredValue(payload.${prismaField})`;
  }).join(' || ');
%>
    if (<%= reqChecks %>) {
      throw new ApprovalError('<%= pascalEntity %> create payload is missing required fields');
    }
<% } %>

    if (ctx.entityId) {
      await tx.<%= prismaDelegate %>.update({
        where: { id: ctx.entityId },
        data: {
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const isCode = fn.includes('code');
  const isEmail = isEmailField(fn);
  const nullable = isNullableField(fn, fieldType);
  let valueExpr = `payload.${prismaField}!`;
  if (isCode) valueExpr = `payload.${prismaField}!.toUpperCase()`;
  // ***** Start Form Builder Testing_5_11 *****
  else if (isEmail) valueExpr = emailValueExpr(prismaField, nullable);
  // **** End Form Builder Testing_5_11 ****
  else if (isRelationId(fn, fieldType)) valueExpr = `payload.${prismaField} ?? null`;
%>
<% if (isEmail) { %>
          // ***** Start Form Builder Testing_5_11 *****
          <%= prismaField %>: <%= valueExpr %>,
          // **** End Form Builder Testing_5_11 ****
<% } else { %>
          <%= prismaField %>: <%= valueExpr %>,
<% } %>
<% }) %>
          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.<%= prismaDelegate %>.create({
      data: {
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const isCode = fn.includes('code');
  const isEmail = isEmailField(fn);
  const nullable = isNullableField(fn, fieldType);
  let valueExpr = `payload.${prismaField}!`;
  if (isCode) valueExpr = `payload.${prismaField}!.toUpperCase()`;
  // ***** Start Form Builder Testing_5_11 *****
  else if (isEmail) valueExpr = emailValueExpr(prismaField, nullable);
  // **** End Form Builder Testing_5_11 ****
  else if (isRelationId(fn, fieldType)) valueExpr = `payload.${prismaField} ?? null`;
%>
<% if (isEmail) { %>
        // ***** Start Form Builder Testing_5_11 *****
        <%= prismaField %>: <%= valueExpr %>,
        // **** End Form Builder Testing_5_11 ****
<% } else { %>
        <%= prismaField %>: <%= valueExpr %>,
<% } %>
<% }) %>
        status: normalizeStatus(payload.status),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return record.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('<%= pascalEntity %> update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.<%= pascal %>UncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };

<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const prismaField = h.changeCase.camel(fn);
  const isCode = fn.includes('code');
  const isEmail = isEmailField(fn);
  const nullable = isNullableField(fn, fieldType);
  let assignExpr = `payload.${prismaField}`;
  if (isCode) assignExpr = `payload.${prismaField}.toUpperCase()`;
  // ***** Start Form Builder Testing_5_11 *****
  else if (isEmail) assignExpr = emailValueExpr(prismaField, nullable);
  // **** End Form Builder Testing_5_11 ****
%>
    if (payload.<%= prismaField %> !== undefined) {
<% if (isEmail) { %>
      // ***** Start Form Builder Testing_5_11 *****
      updateData.<%= prismaField %> = <%= assignExpr %>;
      // **** End Form Builder Testing_5_11 ****
<% } else { %>
      updateData.<%= prismaField %> = <%= assignExpr %>;
<% } %>
    }
<% }) %>
    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.<%= prismaDelegate %>.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('<%= pascalEntity %> delete approval requires entityId');
    }

    await tx.<%= prismaDelegate %>.update({
      where: { id: entityId },
      data: {
        ...softDeleteData(),
        ...clearPendingApprovalData(),
        updatedBy: ctx.actorId,
      },
    });

    return entityId;
  }
}

export default new <%= pascalEntity %>ApprovalApplyHandler();
