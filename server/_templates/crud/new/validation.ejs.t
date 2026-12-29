---
to: src/application/validations/<%= h.changeCase.kebab(name) %>.schema.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascalEntity = h.changeCase.pascal(entity);
const plural = h.inflection.pluralize(entity);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const sortFields = ['id', ...apiFields.map(f => f.split(':')[0].trim()), 'created_at', 'updated_at'];
const sortEnumValues = sortFields.map((f) => `'${f}'`).join(', ');
const defaultSortField = sortFields[1] || 'id';
const hasParentId = apiFields.some(f => f.split(':')[0].trim() === 'parent_id');
const idParamSchema = `z
      .string({ error: '${pascalEntity} ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: '${pascalEntity} ID must be a valid number',
      })`;
function isImageField(fieldName) {
  return fieldName.trim().toLowerCase().startsWith('image');
}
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
const jsonFieldSchema = `z.preprocess(
      (val) => {
        if (typeof val !== 'string') return val;
        const trimmed = val.trim();
        if (!trimmed) return null;
        try {
          return JSON.parse(trimmed);
        } catch {
          return val;
        }
      },
      z.any().optional().nullable()
    )`;
%>
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a <%= entity %>
 */
export const create<%= pascalEntity %>Schema = z.object({
  body: z.object({
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const type = normalizeFieldType(fieldType, fn);
  const optional =
    (fieldType || '').trim().endsWith('?') ||
    isRelationId(fn, fieldType) ||
    fn.includes('description') ||
    isImageField(fn) ||
    type === 'json';
  let zodLine = '';
  if (type === 'json') {
    zodLine = jsonFieldSchema;
  } else if (type === 'number') {
    zodLine = optional
      ? 'z.coerce.number().optional().nullable()'
      : `z.coerce.number({ error: '${fn} is required' })`;
  } else if (type === 'boolean') {
    zodLine = optional ? 'z.boolean().optional()' : 'z.boolean()';
  } else if (isImageField(fn)) {
    zodLine = 'z.string().trim().max(500).optional().nullable()';
  } else if (fn.includes('code')) {
    zodLine = optional
      ? 'z.string().trim().transform((val) => val.toUpperCase()).optional().nullable()'
      : `z.string({ error: '${fn} is required' }).min(1, '${fn} cannot be empty').trim().transform((val) => val.toUpperCase())`;
  } else if (fn.toLowerCase().includes('email')) {
    zodLine = optional
      // ***** Start Form Builder Testing_5_11 *****
      ? 'z.preprocess((value) => value === \'\' ? null : value, z.string().email().max(255).trim().optional().nullable())'
      // **** End Form Builder Testing_5_11 ****
      : `z.string({ error: '${fn} is required' }).email().max(255).trim()`;
  } else {
    zodLine = optional
      ? 'z.string().trim().optional().nullable()'
      : `z.string({ error: '${fn} is required' }).min(1, '${fn} cannot be empty').trim()`;
  }
%>
<% if (fn.toLowerCase().includes('email') && optional) { %>
    // ***** Start Form Builder Testing_5_11 *****
    '<%- fn %>': <%- zodLine %>,
    // **** End Form Builder Testing_5_11 ****
<% } else { %>
    '<%- fn %>': <%- zodLine %>,
<% } %>
<% }) %>
    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a <%= entity %>
 */
export const update<%= pascalEntity %>Schema = z.object({
  params: z.object({
    id: <%- idParamSchema %>,
  }),
  body: z.object({
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const type = normalizeFieldType(fieldType, fn);
  let zodLine = '';
  if (type === 'json') {
    zodLine = jsonFieldSchema;
  } else if (type === 'number') {
    zodLine = 'z.coerce.number().optional().nullable()';
  } else if (type === 'boolean') {
    zodLine = 'z.boolean().optional()';
  } else if (isImageField(fn)) {
    zodLine = 'z.string().trim().max(500).optional().nullable()';
  } else if (fn.includes('code')) {
    zodLine = 'z.string().trim().transform((val) => val.toUpperCase()).optional().nullable()';
  } else if (fn.toLowerCase().includes('email')) {
    // ***** Start Form Builder Testing_5_11 *****
    zodLine = 'z.preprocess((value) => value === \'\' ? null : value, z.string().email().max(255).trim().optional().nullable())';
    // **** End Form Builder Testing_5_11 ****
  } else {
    zodLine = 'z.string().trim().optional().nullable()';
  }
%>
<% if (fn.toLowerCase().includes('email')) { %>
    // ***** Start Form Builder Testing_5_11 *****
    '<%- fn %>': <%- zodLine %>,
    // **** End Form Builder Testing_5_11 ****
<% } else { %>
    '<%- fn %>': <%- zodLine %>,
<% } %>
<% }) %>
    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a <%= entity %> by ID
 */
export const get<%= pascalEntity %>ByIdSchema = z.object({
  params: z.object({
    id: <%- idParamSchema %>,
  }),
});

/**
 * Schema for deleting a <%= entity %>
 */
export const delete<%= pascalEntity %>Schema = z.object({
  params: z.object({
    id: <%- idParamSchema %>,
  }),
});

/**
 * Schema for listing <%= plural %>
 */
export const list<%= h.changeCase.pascal(plural) %>Schema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),
<% if (hasParentId) { %>
    parent_id: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
        message: 'Parent ID must be a positive number',
      }),
<% } %>
    sort_by: z
      .enum([<%- sortEnumValues %>], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('<%- defaultSortField %>'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting <%= plural %> to Excel
 */
export const export<%= h.changeCase.pascal(plural) %>Schema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),
<% if (hasParentId) { %>
    parent_id: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
        message: 'Parent ID must be a positive number',
      }),
<% } %>
    sort_by: z
      .enum([<%- sortEnumValues %>], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('<%- defaultSortField %>'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});
<% if (hasParentId) { %>

/**
 * Schema for <%= entity %> tree
 */
export const get<%= pascalEntity %>TreeSchema = z.object({
  query: z.object({
    active_only: z
      .enum(['true', 'false'])
      .optional()
      .default('true')
      .transform((val) => val === 'true'),
  }),
});

/**
 * Schema for <%= entity %> children / descendants
 */
export const get<%= pascalEntity %>ChildrenSchema = z.object({
  params: z.object({
    id: <%- idParamSchema %>,
  }),
  query: z.object({
    active_only: z
      .enum(['true', 'false'])
      .optional()
      .default('false')
      .transform((val) => val === 'true'),
  }),
});

export const get<%= pascalEntity %>DescendantsSchema = get<%= pascalEntity %>ChildrenSchema;
<% } %>

/**
 * Schema for <%= entity %> import template download
 */
export const import<%= pascalEntity %>TemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
