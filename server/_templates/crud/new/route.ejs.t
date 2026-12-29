---
to: src/application/routes/<%= h.changeCase.kebab(name) %>.routes.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const plural = h.inflection.pluralize(entity);
const pluralKebab = h.changeCase.kebab(plural);
const pluralLabel = plural.charAt(0).toUpperCase() + plural.slice(1);
const singularLabel = entity.charAt(0).toUpperCase() + entity.slice(1);
const menuRouteKey = h.changeCase.constantCase(plural);
const controllerVar = h.changeCase.camel(name) + 'Controller';
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const hasParentId = apiFields.some(f => f.split(':')[0].trim() === 'parent_id');
const adminPath = `/admin/${pluralKebab}`;
const sortFields = ['id', ...apiFields.map(f => f.split(':')[0].trim()), 'created_at', 'updated_at'];
const sortFieldsDoc = sortFields.map(f => `\`${f}\``).join(', ');
const searchFields = apiFields
  .filter(f => {
    const fn = f.split(':')[0].trim();
    return normalizeFieldType(f.split(':')[1], fn) === 'string' && !isImageField(fn);
  })
  .map(f => f.split(':')[0].trim());
const searchDoc = searchFields.length > 0 ? searchFields.join(' or ') : 'supported text fields';
const rejectExampleField =
  apiFields.find(f => f.split(':')[0].trim().includes('code'))?.split(':')[0].trim()
  || apiFields.find(f => f.split(':')[0].trim() === 'name')?.split(':')[0].trim()
  || 'invalid data';
const hasCodeField = apiFields.some(f => f.split(':')[0].trim().includes('code'));
const hasNameField = apiFields.some(f => f.split(':')[0].trim() === 'name');
const codeField = apiFields.find(f => f.split(':')[0].trim().includes('code'));
const uniqueFieldName = hasCodeField && codeField
  ? codeField.split(':')[0].trim()
  : hasNameField ? 'name' : null;
const importColumnKeys = [...apiFields.map(f => f.split(':')[0].trim()), 'status'];
const importColumnsDoc = importColumnKeys.map(f => `\`${f}\``).join(', ');
const upsertKeyDoc = uniqueFieldName ? `\`${uniqueFieldName}\`` : 'none (create-only)';
const imageFields = apiFields
  .map(f => f.split(':')[0].trim())
  .filter((fn) => isImageField(fn));
const hasImageFields = imageFields.length > 0;
const imageUploadFieldsLiteral = imageFields
  .map((fn) => `{ name: '${fn}', maxCount: 1 }`)
  .join(', ');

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

function swaggerFieldType(fieldType, fieldName) {
  const type = normalizeFieldType(fieldType, fieldName);
  if (type === 'number') return isRelationId(fieldName, fieldType) ? 'integer|null' : 'integer';
  if (type === 'boolean') return 'boolean';
  if (type === 'json') return 'object|null';
  if (isImageField(fieldName)) return 'string|file|null';
  return 'string';
}

function isOptionalField(fieldName, fieldType) {
  const type = normalizeFieldType(fieldType, fieldName);
  return isRelationId(fieldName, fieldType) || fieldName.includes('description') || isImageField(fieldName) || type === 'json';
}

function fieldLabel(fieldName) {
  return fieldName.replace(/_/g, ' ');
}
%>
import {
  create<%= pascalEntity %>Schema,
  update<%= pascalEntity %>Schema,
  get<%= pascalEntity %>ByIdSchema,
  delete<%= pascalEntity %>Schema,
  list<%= h.changeCase.pascal(plural) %>Schema,
  export<%= h.changeCase.pascal(plural) %>Schema,
  import<%= pascalEntity %>TemplateSchema,
<% if (hasParentId) { %>
  get<%= pascalEntity %>TreeSchema,
  get<%= pascalEntity %>ChildrenSchema,
  get<%= pascalEntity %>DescendantsSchema,
<% } %>
} from '@application/validations/<%= h.changeCase.kebab(name) %>.schema';
import { update<%= pascalEntity %>StatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import <%= controllerVar %> from '@controllers/<%= h.changeCase.kebab(name) %>.controller';
import { MenuRoute, PermissionAction } from '@application/constants';
import { registerEntityStatusRoutes } from './entity-status.routes';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import {
  decryptCustomRequestBody,
  optionalDecryptCustomRequestBody,
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { ALLOWED_MIME_TYPES, FILE_SIZE_LIMITS, upload } from '@middleware/upload.middleware';
import { Router } from 'express';
<% if (hasImageFields) { %>

const <%= h.changeCase.camel(entity) %>ImageUpload = upload.fields(
  [<%- imageUploadFieldsLiteral %>],
  {
    allowedTypes: ALLOWED_MIME_TYPES.images,
    maxFileSize: FILE_SIZE_LIMITS.images,
  }
);
<% } %>

const router = Router();

router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /<%= pluralKebab %>/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a <%= entity %> approval request
 *     description: |
 *       Approve a pending <%= entity %> create/update/delete request and apply the changes.
 *       Requires `approval` permission on <%= singularLabel %> Management (`<%= adminPath %>`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: <%= pascalEntity %> approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> approval request approved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/approvals/:requestId/approve',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  <%= controllerVar %>.approveApproval
);

/**
 * @swagger
 * /<%= pluralKebab %>/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a <%= entity %> approval request
 *     description: |
 *       Reject a pending <%= entity %> create/update/delete request.
 *       Requires `approval` permission on <%= singularLabel %> Management (`<%= adminPath %>`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid <%= rejectExampleField %>" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: <%= pascalEntity %> approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> approval request rejected successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/approvals/:requestId/reject',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  <%= controllerVar %>.rejectApproval
);

/**
 * @swagger
 * /<%= pluralKebab %>/active/list:
 *   get:
 *     summary: Get all active <%= plural %>
 *     description: |
 *       Retrieve active <%= plural %> with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by <%= searchDoc %>
<% if (hasParentId) { -%>
 *         - `parent_id` (integer|null, optional): Filter by parent <%= entity %> ID
<% } -%>
 *         - `sort_by` (string, optional): <%= sortFieldsDoc %>
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: Active <%= plural %> retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/active/list',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.VIEW),
  attachPermissions(MenuRoute.<%= menuRouteKey %>),
  decryptCustomQueryParams,
  validateRequest(list<%= h.changeCase.pascal(plural) %>Schema),
  <%= controllerVar %>.findAllActive
);

/**
 * @swagger
 * /<%= pluralKebab %>/export/excel:
 *   get:
 *     summary: Export <%= plural %> to Excel
 *     description: |
 *       Export filtered <%= entity %> data as an Excel (.xlsx) file.
 *       Supports the same filters as the <%= entity %> list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by <%= searchDoc %>
 *         - `status` (string, optional): `active` or `inactive`
<% if (hasParentId) { -%>
 *         - `parent_id` (integer|null, optional): Filter by parent <%= entity %> ID
<% } -%>
 *         - `sort_by` (string, optional): <%= sortFieldsDoc %>
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: Excel file download
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/export/excel',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(export<%= h.changeCase.pascal(plural) %>Schema),
  <%= controllerVar %>.exportExcel
);

/**
 * @swagger
 * /<%= pluralKebab %>/import:
 *   get:
 *     summary: Download <%= entity %> import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk <%= entity %> import.
 *       Requires `import` permission on <%= singularLabel %> Management (`<%= adminPath %>`).
 *
 *       **Columns:** <%= importColumnsDoc %>
 *       **Upsert key:** <%= upsertKeyDoc %>
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: format
 *         required: false
 *         schema:
 *           type: string
 *           enum: [csv, xlsx]
 *           default: csv
 *         description: Template file format
 *     responses:
 *       200:
 *         description: Import template file
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 *               format: binary
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 *   post:
 *     summary: Import <%= plural %> from CSV or Excel
 *     description: |
 *       Upsert <%= plural %> from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on <%= singularLabel %> Management (`<%= adminPath %>`).
 *       Maker-checker follows the existing <%= entity %> create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** <%= upsertKeyDoc %>
 *       **Columns:** <%= importColumnsDoc %>
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV or XLSX import file
 *     responses:
 *       200:
 *         description: Import completed (may include partial row failures)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/import',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(import<%= pascalEntity %>TemplateSchema),
  <%= controllerVar %>.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.IMPORT),
  upload.importFile('file'),
  <%= controllerVar %>.importFile
);

<% if (hasParentId) { %>
/**
 * @swagger
 * /<%= pluralKebab %>/tree:
 *   get:
 *     summary: Get <%= entity %> tree
 *     description: |
 *       Retrieve hierarchical <%= entity %> structure with nested children.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `active_only` (boolean, optional): Filter only active <%= plural %> (default true)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> tree retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/tree',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.VIEW),
  attachPermissions(MenuRoute.<%= menuRouteKey %>),
  decryptCustomQueryParams,
  validateRequest(get<%= pascalEntity %>TreeSchema),
  <%= controllerVar %>.find<%= pascalEntity %>Tree
);

/**
 * @swagger
 * /<%= pluralKebab %>/roots/list:
 *   get:
 *     summary: Get root <%= plural %>
 *     description: |
 *       Retrieve top-level <%= plural %> with no parent (parent_id is null).
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Root <%= plural %> retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/roots/list',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.VIEW),
  attachPermissions(MenuRoute.<%= menuRouteKey %>),
  <%= controllerVar %>.findRoot<%= h.changeCase.pascal(plural) %>
);

<% } %>
/**
 * @swagger
 * /<%= pluralKebab %>:
 *   get:
 *     summary: Get all <%= plural %>
 *     description: |
 *       Retrieve <%= plural %> with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by <%= searchDoc %>
 *         - `status` (string, optional): `active` or `inactive`
<% if (hasParentId) { -%>
 *         - `parent_id` (integer|null, optional): Filter by parent <%= entity %> ID
<% } -%>
 *         - `sort_by` (string, optional): <%= sortFieldsDoc %>
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: <%= pluralLabel %> retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.VIEW),
  attachPermissions(MenuRoute.<%= menuRouteKey %>),
  decryptCustomQueryParams,
  validateRequest(list<%= h.changeCase.pascal(plural) %>Schema),
  <%= controllerVar %>.findAll
);

<% if (hasParentId) { %>
/**
 * @swagger
 * /<%= pluralKebab %>/{id}/children:
 *   get:
 *     summary: Get children of a <%= entity %>
 *     description: |
 *       Retrieve direct child <%= plural %> of a parent <%= entity %>.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `active_only` (boolean, optional): Filter only active child <%= plural %> (default false)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Parent <%= pascalEntity %> ID
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> children retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/:id/children',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.VIEW),
  attachPermissions(MenuRoute.<%= menuRouteKey %>),
  decryptCustomQueryParams,
  validateRequest(get<%= pascalEntity %>ChildrenSchema),
  <%= controllerVar %>.findChildren
);

/**
 * @swagger
 * /<%= pluralKebab %>/{id}/descendants:
 *   get:
 *     summary: Get all descendant <%= plural %>
 *     description: |
 *       Retrieve all nested child <%= plural %> under a parent <%= entity %> at every level.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `active_only` (boolean, optional): Filter only active descendant <%= plural %> (default false)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Parent <%= pascalEntity %> ID
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> descendants retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/:id/descendants',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.VIEW),
  attachPermissions(MenuRoute.<%= menuRouteKey %>),
  decryptCustomQueryParams,
  validateRequest(get<%= pascalEntity %>DescendantsSchema),
  <%= controllerVar %>.findAllDescendants
);

<% } %>
/**
 * @swagger
 * /<%= pluralKebab %>/{id}:
 *   get:
 *     summary: Get <%= entity %> by ID
 *     description: |
 *       Retrieve a <%= entity %> by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: <%= pascalEntity %> ID
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.VIEW),
  attachPermissions(MenuRoute.<%= menuRouteKey %>),
  validateRequest(get<%= pascalEntity %>ByIdSchema),
  <%= controllerVar %>.findById
);

/**
 * @swagger
 * /<%= pluralKebab %>:
 *   post:
 *     summary: Create a new <%= entity %>
 *     description: |
 *       Create a new <%= entity %><% if (hasParentId) { %>, optionally under a parent <%= entity %><% } %>.
<% if (hasImageFields) { -%>
 *
 *       **Request:** multipart/form-data (not encrypted).
 *       - Text fields:
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  if (isImageField(fn)) return;
  const reqLabel = isOptionalField(fn, fieldType) ? 'optional' : 'required';
-%>
 *         - `<%= fn %>` (<%= swaggerFieldType(fieldType, fn) %>, <%= reqLabel %>): <%= pascalEntity %> <%= fieldLabel(fn) %>
<% }); -%>
 *         - `status` (string, optional): `active` or `inactive`
 *       - File fields (images; stored path/URL saved on the matching column):
<% imageFields.forEach(fn => { -%>
 *         - `<%= fn %>` (file, optional): <%= pascalEntity %> <%= fieldLabel(fn) %>
<% }); -%>
 *       - You may also pass an existing image path/URL string for any `image*` field instead of uploading a file.
<% } else { -%>
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  const reqLabel = isOptionalField(fn, fieldType) ? 'optional' : 'required';
-%>
 *         - `<%= fn %>` (<%= swaggerFieldType(fieldType, fn) %>, <%= reqLabel %>): <%= pascalEntity %> <%= fieldLabel(fn) %>
<% }); -%>
 *         - `status` (string, optional): `active` or `inactive`
<% } -%>
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
<% if (hasImageFields) { -%>
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  if (isImageField(fn)) {
-%>
 *               <%= fn %>:
 *                 type: string
 *                 format: binary
 *                 description: Image file (path/URL stored after upload)
<%  } else if (normalizeFieldType(fieldType, fn) === 'json') {
-%>
 *               <%= fn %>:
 *                 type: string
 *                 description: JSON string or object
<%  } else if (normalizeFieldType(fieldType, fn) === 'number') {
-%>
 *               <%= fn %>:
 *                 type: integer
<%  } else if (normalizeFieldType(fieldType, fn) === 'boolean') {
-%>
 *               <%= fn %>:
 *                 type: boolean
<%  } else {
-%>
 *               <%= fn %>:
 *                 type: string
<%  }
}); -%>
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
<% } else { -%>
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
<% } -%>
 *     responses:
 *       201:
 *         description: <%= pascalEntity %> created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       409:
 *         $ref: '#/components/responses/ConflictError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.ADD),
<% if (hasImageFields) { -%>
  <%= h.changeCase.camel(entity) %>ImageUpload,
  optionalDecryptCustomRequestBody,
<% } else { -%>
  decryptCustomRequestBody,
<% } -%>
  validateRequest(create<%= pascalEntity %>Schema),
  <%= controllerVar %>.create
);

/**
 * @swagger
 * /<%= pluralKebab %>/{id}:
 *   put:
 *     summary: Update a <%= entity %>
 *     description: |
 *       Update an existing <%= entity %><% if (hasParentId) { %>, including parent assignment<% } %>.
<% if (hasImageFields) { -%>
 *
 *       **Request:** multipart/form-data (not encrypted).
 *       - Text fields (all optional):
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  if (isImageField(fn)) return;
-%>
 *         - `<%= fn %>` (<%= swaggerFieldType(fieldType, fn) %>, optional): <%= pascalEntity %> <%= fieldLabel(fn) %>
<% }); -%>
 *         - `status` (string, optional): `active` or `inactive`
 *       - File fields (images; stored path/URL saved on the matching column):
<% imageFields.forEach(fn => { -%>
 *         - `<%= fn %>` (file, optional): <%= pascalEntity %> <%= fieldLabel(fn) %>
<% }); -%>
 *       - You may also pass an existing image path/URL string for any `image*` field instead of uploading a file.
<% } else { -%>
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
-%>
 *         - `<%= fn %>` (<%= swaggerFieldType(fieldType, fn) %>, optional): <%= pascalEntity %> <%= fieldLabel(fn) %>
<% }); -%>
 *         - `status` (string, optional): `active` or `inactive`
<% } -%>
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: <%= pascalEntity %> ID
 *     requestBody:
 *       required: true
 *       content:
<% if (hasImageFields) { -%>
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
<% apiFields.forEach(field => {
  const [fieldName, fieldType] = field.split(':');
  const fn = fieldName.trim();
  if (isImageField(fn)) {
-%>
 *               <%= fn %>:
 *                 type: string
 *                 format: binary
 *                 description: Image file (path/URL stored after upload)
<%  } else if (normalizeFieldType(fieldType, fn) === 'json') {
-%>
 *               <%= fn %>:
 *                 type: string
 *                 description: JSON string or object
<%  } else if (normalizeFieldType(fieldType, fn) === 'number') {
-%>
 *               <%= fn %>:
 *                 type: integer
<%  } else if (normalizeFieldType(fieldType, fn) === 'boolean') {
-%>
 *               <%= fn %>:
 *                 type: boolean
<%  } else {
-%>
 *               <%= fn %>:
 *                 type: string
<%  }
}); -%>
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
<% } else { -%>
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
<% } -%>
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       409:
 *         $ref: '#/components/responses/ConflictError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.put(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.EDIT),
<% if (hasImageFields) { -%>
  <%= h.changeCase.camel(entity) %>ImageUpload,
  optionalDecryptCustomRequestBody,
<% } else { -%>
  decryptCustomRequestBody,
<% } -%>
  validateRequest(update<%= pascalEntity %>Schema),
  <%= controllerVar %>.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.<%= menuRouteKey %>,
  update<%= pascalEntity %>StatusSchema,
  <%= controllerVar %>.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /<%= pluralKebab %>/{id}:
 *   delete:
 *     summary: Delete a <%= entity %> (soft delete)
 *     description: |
 *       Soft delete a <%= entity %> by setting deleted_at.<% if (hasParentId) { %> Fails if the <%= entity %> has child <%= plural %>.<% } %>
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - <%= pluralLabel %>
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: <%= pascalEntity %> ID
 *     responses:
 *       200:
 *         description: <%= pascalEntity %> deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.delete(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.<%= menuRouteKey %>, PermissionAction.DELETE),
  validateRequest(delete<%= pascalEntity %>Schema),
  <%= controllerVar %>.delete
);

export default router;
