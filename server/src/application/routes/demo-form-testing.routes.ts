
import {
  createDemoFormTestingSchema,
  updateDemoFormTestingSchema,
  getDemoFormTestingByIdSchema,
  deleteDemoFormTestingSchema,
  listDemoFormTestingsSchema,
  exportDemoFormTestingsSchema,
  importDemoFormTestingTemplateSchema,

} from '@application/validations/demo-form-testing.schema';
import { updateDemoFormTestingStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import demoFormTestingController from '@controllers/demo-form-testing.controller';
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


const router = Router();

router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /demo-form-testings/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a demoFormTesting approval request
 *     description: |
 *       Approve a pending demoFormTesting create/update/delete request and apply the changes.
 *       Requires `approval` permission on DemoFormTesting Management (`/admin/demo-form-testings`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: DemoFormTesting approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: DemoFormTesting approval request approved successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  demoFormTestingController.approveApproval
);

/**
 * @swagger
 * /demo-form-testings/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a demoFormTesting approval request
 *     description: |
 *       Reject a pending demoFormTesting create/update/delete request.
 *       Requires `approval` permission on DemoFormTesting Management (`/admin/demo-form-testings`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid name" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: DemoFormTesting approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: DemoFormTesting approval request rejected successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  demoFormTestingController.rejectApproval
);

/**
 * @swagger
 * /demo-form-testings/active/list:
 *   get:
 *     summary: Get all active demoFormTestings
 *     description: |
 *       Retrieve active demoFormTestings with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name
 *         - `sort_by` (string, optional): `id`, `name`, `multi_select`, `multi_images`, `menu_items`, `state_id`, `district_id`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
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
 *         description: Active demoFormTestings retrieved successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.DEMO_FORM_TESTINGS),
  decryptCustomQueryParams,
  validateRequest(listDemoFormTestingsSchema),
  demoFormTestingController.findAllActive
);

/**
 * @swagger
 * /demo-form-testings/export/excel:
 *   get:
 *     summary: Export demoFormTestings to Excel
 *     description: |
 *       Export filtered demoFormTesting data as an Excel (.xlsx) file.
 *       Supports the same filters as the demoFormTesting list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by name
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `name`, `multi_select`, `multi_images`, `menu_items`, `state_id`, `district_id`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - DemoFormTestings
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportDemoFormTestingsSchema),
  demoFormTestingController.exportExcel
);

/**
 * @swagger
 * /demo-form-testings/import:
 *   get:
 *     summary: Download demoFormTesting import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk demoFormTesting import.
 *       Requires `import` permission on DemoFormTesting Management (`/admin/demo-form-testings`).
 *
 *       **Columns:** `name`, `multi_select`, `multi_images`, `menu_items`, `state_id`, `district_id`, `status`
 *       **Upsert key:** `name`
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - DemoFormTestings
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
 *     summary: Import demoFormTestings from CSV or Excel
 *     description: |
 *       Upsert demoFormTestings from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on DemoFormTesting Management (`/admin/demo-form-testings`).
 *       Maker-checker follows the existing demoFormTesting create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** `name`
 *       **Columns:** `name`, `multi_select`, `multi_images`, `menu_items`, `state_id`, `district_id`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - DemoFormTestings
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importDemoFormTestingTemplateSchema),
  demoFormTestingController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.IMPORT),
  upload.importFile('file'),
  demoFormTestingController.importFile
);


/**
 * @swagger
 * /demo-form-testings:
 *   get:
 *     summary: Get all demoFormTestings
 *     description: |
 *       Retrieve demoFormTestings with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `name`, `multi_select`, `multi_images`, `menu_items`, `state_id`, `district_id`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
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
 *         description: DemoFormTestings retrieved successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.DEMO_FORM_TESTINGS),
  decryptCustomQueryParams,
  validateRequest(listDemoFormTestingsSchema),
  demoFormTestingController.findAll
);


/**
 * @swagger
 * /demo-form-testings/{id}:
 *   get:
 *     summary: Get demoFormTesting by ID
 *     description: |
 *       Retrieve a demoFormTesting by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: DemoFormTesting ID
 *     responses:
 *       200:
 *         description: DemoFormTesting retrieved successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.DEMO_FORM_TESTINGS),
  validateRequest(getDemoFormTestingByIdSchema),
  demoFormTestingController.findById
);

/**
 * @swagger
 * /demo-form-testings:
 *   post:
 *     summary: Create a new demoFormTesting
 *     description: |
 *       Create a new demoFormTesting.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, required): DemoFormTesting name
 *         - `multi_select` (object|null, optional): DemoFormTesting multi select
 *         - `multi_images` (object|null, optional): DemoFormTesting multi images
 *         - `menu_items` (object|null, optional): DemoFormTesting menu items
 *         - `state_id` (integer|null, optional): DemoFormTesting state id
 *         - `district_id` (integer|null, optional): DemoFormTesting district id
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       201:
 *         description: DemoFormTesting created successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createDemoFormTestingSchema),
  demoFormTestingController.create
);

/**
 * @swagger
 * /demo-form-testings/{id}:
 *   put:
 *     summary: Update a demoFormTesting
 *     description: |
 *       Update an existing demoFormTesting.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, optional): DemoFormTesting name
 *         - `multi_select` (object|null, optional): DemoFormTesting multi select
 *         - `multi_images` (object|null, optional): DemoFormTesting multi images
 *         - `menu_items` (object|null, optional): DemoFormTesting menu items
 *         - `state_id` (integer|null, optional): DemoFormTesting state id
 *         - `district_id` (integer|null, optional): DemoFormTesting district id
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: DemoFormTesting ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: DemoFormTesting updated successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateDemoFormTestingSchema),
  demoFormTestingController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.DEMO_FORM_TESTINGS,
  updateDemoFormTestingStatusSchema,
  demoFormTestingController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /demo-form-testings/{id}:
 *   delete:
 *     summary: Delete a demoFormTesting (soft delete)
 *     description: |
 *       Soft delete a demoFormTesting by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - DemoFormTestings
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: DemoFormTesting ID
 *     responses:
 *       200:
 *         description: DemoFormTesting deleted successfully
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
  requirePermission(MenuRoute.DEMO_FORM_TESTINGS, PermissionAction.DELETE),
  validateRequest(deleteDemoFormTestingSchema),
  demoFormTestingController.delete
);

export default router;
