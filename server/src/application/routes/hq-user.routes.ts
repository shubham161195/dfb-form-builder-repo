
import {
  createHqUserSchema,
  updateHqUserSchema,
  getHqUserByIdSchema,
  deleteHqUserSchema,
  listHqUsersSchema,
  exportHqUsersSchema,
  importHqUserTemplateSchema,

} from '@application/validations/hq-user.schema';
import { updateHqUserStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import hqUserController from '@controllers/hq-user.controller';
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
 * /hq-users/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a hqUser approval request
 *     description: |
 *       Approve a pending hqUser create/update/delete request and apply the changes.
 *       Requires `approval` permission on HqUser Management (`/admin/hq-users`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: HqUser approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: HqUser approval request approved successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  hqUserController.approveApproval
);

/**
 * @swagger
 * /hq-users/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a hqUser approval request
 *     description: |
 *       Reject a pending hqUser create/update/delete request.
 *       Requires `approval` permission on HqUser Management (`/admin/hq-users`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: HqUser approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: HqUser approval request rejected successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  hqUserController.rejectApproval
);

/**
 * @swagger
 * /hq-users/active/list:
 *   get:
 *     summary: Get all active hqUsers
 *     description: |
 *       Retrieve active hqUsers with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by full_name or email or phone or role_name or region or store_name or audit_notes
 *         - `sort_by` (string, optional): `id`, `full_name`, `email`, `phone`, `role_name`, `region`, `store_name`, `audit_notes`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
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
 *         description: Active hqUsers retrieved successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.HQ_USERS),
  decryptCustomQueryParams,
  validateRequest(listHqUsersSchema),
  hqUserController.findAllActive
);

/**
 * @swagger
 * /hq-users/export/excel:
 *   get:
 *     summary: Export hqUsers to Excel
 *     description: |
 *       Export filtered hqUser data as an Excel (.xlsx) file.
 *       Supports the same filters as the hqUser list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by full_name or email or phone or role_name or region or store_name or audit_notes
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `full_name`, `email`, `phone`, `role_name`, `region`, `store_name`, `audit_notes`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - HqUsers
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportHqUsersSchema),
  hqUserController.exportExcel
);

/**
 * @swagger
 * /hq-users/import:
 *   get:
 *     summary: Download hqUser import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk hqUser import.
 *       Requires `import` permission on HqUser Management (`/admin/hq-users`).
 *
 *       **Columns:** `full_name`, `email`, `phone`, `role_name`, `region`, `store_name`, `audit_notes`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - HqUsers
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
 *     summary: Import hqUsers from CSV or Excel
 *     description: |
 *       Upsert hqUsers from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on HqUser Management (`/admin/hq-users`).
 *       Maker-checker follows the existing hqUser create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `full_name`, `email`, `phone`, `role_name`, `region`, `store_name`, `audit_notes`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - HqUsers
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importHqUserTemplateSchema),
  hqUserController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.IMPORT),
  upload.importFile('file'),
  hqUserController.importFile
);


/**
 * @swagger
 * /hq-users:
 *   get:
 *     summary: Get all hqUsers
 *     description: |
 *       Retrieve hqUsers with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by full_name or email or phone or role_name or region or store_name or audit_notes
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `full_name`, `email`, `phone`, `role_name`, `region`, `store_name`, `audit_notes`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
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
 *         description: HqUsers retrieved successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.HQ_USERS),
  decryptCustomQueryParams,
  validateRequest(listHqUsersSchema),
  hqUserController.findAll
);


/**
 * @swagger
 * /hq-users/{id}:
 *   get:
 *     summary: Get hqUser by ID
 *     description: |
 *       Retrieve a hqUser by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: HqUser ID
 *     responses:
 *       200:
 *         description: HqUser retrieved successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.HQ_USERS),
  validateRequest(getHqUserByIdSchema),
  hqUserController.findById
);

/**
 * @swagger
 * /hq-users:
 *   post:
 *     summary: Create a new hqUser
 *     description: |
 *       Create a new hqUser.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `full_name` (string, required): HqUser full name
 *         - `email` (string, required): HqUser email
 *         - `phone` (string, required): HqUser phone
 *         - `role_name` (string, required): HqUser role name
 *         - `region` (string, required): HqUser region
 *         - `store_name` (string, required): HqUser store name
 *         - `audit_notes` (string, required): HqUser audit notes
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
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
 *         description: HqUser created successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createHqUserSchema),
  hqUserController.create
);

/**
 * @swagger
 * /hq-users/{id}:
 *   put:
 *     summary: Update a hqUser
 *     description: |
 *       Update an existing hqUser.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `full_name` (string, optional): HqUser full name
 *         - `email` (string, optional): HqUser email
 *         - `phone` (string, optional): HqUser phone
 *         - `role_name` (string, optional): HqUser role name
 *         - `region` (string, optional): HqUser region
 *         - `store_name` (string, optional): HqUser store name
 *         - `audit_notes` (string, optional): HqUser audit notes
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: HqUser ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: HqUser updated successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateHqUserSchema),
  hqUserController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.HQ_USERS,
  updateHqUserStatusSchema,
  hqUserController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /hq-users/{id}:
 *   delete:
 *     summary: Delete a hqUser (soft delete)
 *     description: |
 *       Soft delete a hqUser by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - HqUsers
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: HqUser ID
 *     responses:
 *       200:
 *         description: HqUser deleted successfully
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
  requirePermission(MenuRoute.HQ_USERS, PermissionAction.DELETE),
  validateRequest(deleteHqUserSchema),
  hqUserController.delete
);

export default router;
