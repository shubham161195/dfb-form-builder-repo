
import {
  createRoTypesSchema,
  updateRoTypesSchema,
  getRoTypesByIdSchema,
  deleteRoTypesSchema,
  listRoTypesSchema,
  exportRoTypesSchema,
  importRoTypesTemplateSchema,

} from '@application/validations/ro-types.schema';
import { updateRoTypesStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import roTypesController from '@controllers/ro-types.controller';
import { MenuRoute, PermissionAction } from '@application/constants';
import { registerEntityStatusRoutes } from './entity-status.routes';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import {
  decryptCustomRequestBody,
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { ALLOWED_MIME_TYPES, FILE_SIZE_LIMITS, upload } from '@middleware/upload.middleware';
import { Router } from 'express';


const router = Router();

router.use(encryptCustomResponseBody);

// /**
//  * @swagger
//  * /ro-types/approvals/{requestId}/approve:
//  *   post:
//  *     summary: Approve a ro-types approval request
//  *     description: |
//  *       Approve a pending roTypes create/update/delete request and apply the changes.
//  *       Requires `approval` permission on Ro_types Management (`/admin/ro-types`).
//  *       The maker cannot approve their own request.
//  *
//  *       **Request body (encrypted):**
//  *       - Send `{ "request_data": "<encrypted token>" }` only.
//  *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
//  *
//  *       **Response (encrypted):**
//  *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: requestId
//  *         required: true
//  *         schema:
//  *           type: integer
//  *         description: RoTypes approval request ID
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             $ref: '#/components/schemas/EncryptedRequestBody'
//  *     responses:
//  *       200:
//  *         description: RoTypes approval request approved successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       400:
//  *         $ref: '#/components/responses/BadRequestError'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       403:
//  *         $ref: '#/components/responses/ForbiddenError'
//  *       404:
//  *         $ref: '#/components/responses/NotFoundError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.post(
//   '/approvals/:requestId/approve',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.APPROVAL),
//   decryptCustomRequestBody,
//   validateRequest(approveEntityApprovalSchema),
//   roTypesController.approveApproval
// );

// /**
//  * @swagger
//  * /ro-types/approvals/{requestId}/reject:
//  *   post:
//  *     summary: Reject a roTypes approval request
//  *     description: |
//  *       Reject a pending roTypes create/update/delete request.
//  *       Requires `approval` permission on Ro_types Management (`/admin/ro-types`).
//  *       The maker cannot reject their own request.
//  *
//  *       **Request body (encrypted):**
//  *       - Send `{ "request_data": "<encrypted token>" }` only.
//  *       - Encrypt `{ "reason": "Invalid name" }` using `/custom-crypto/encrypt`.
//  *
//  *       **Response (encrypted):**
//  *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: requestId
//  *         required: true
//  *         schema:
//  *           type: integer
//  *         description: RoTypes approval request ID
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             $ref: '#/components/schemas/EncryptedRequestBody'
//  *     responses:
//  *       200:
//  *         description: RoTypes approval request rejected successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       403:
//  *         $ref: '#/components/responses/ForbiddenError'
//  *       404:
//  *         $ref: '#/components/responses/NotFoundError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.post(
//   '/approvals/:requestId/reject',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.APPROVAL),
//   decryptCustomRequestBody,
//   validateRequest(rejectEntityApprovalSchema),
//   roTypesController.rejectApproval
// );

/**
 * @swagger
 * /ro-types/active/list:
 *   get:
 *     summary: Get active ro_types
 *     description: |
 *       Retrieve active ro_types with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or description
 *         - `sort_by` (string, optional): `id`, `name`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Ro_types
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
 *         description: Active ro_types retrieved successfully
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
  requirePermission(MenuRoute.RO_TYPES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.RO_TYPES),
  decryptCustomQueryParams,
  validateRequest(listRoTypesSchema),
  roTypesController.findAllActive
);

// /**
//  * @swagger
//  * /ro-types/export/excel:
//  *   get:
//  *     summary: Export roTypes to Excel
//  *     description: |
//  *       Export filtered roTypes data as an Excel (.xlsx) file.
//  *       Supports the same filters as the roTypes list API.
//  *       Excel generation runs in a worker thread when available.
//  *
//  *       **Query (encrypted):**
//  *       - Send only `?request_data=<encrypted token>`.
//  *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
//  *         - `search` (string, optional): Search by name
//  *         - `status` (string, optional): `active` or `inactive`
//  *         - `sort_by` (string, optional): `id`, `name`, `created_at`, `updated_at`
//  *         - `sort_order` (string, optional): `ASC` or `DESC`
//  *
//  *       **Response:** Excel file download (binary, not encrypted).
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: request_data
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: Encrypted query payload from POST /custom-crypto/encrypt
//  *     responses:
//  *       200:
//  *         description: Excel file download
//  *         content:
//  *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
//  *             schema:
//  *               type: string
//  *               format: binary
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       403:
//  *         $ref: '#/components/responses/ForbiddenError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.get(
//   '/export/excel',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.EXPORT),
//   decryptCustomQueryParams,
//   validateRequest(exportRoTypesSchema),
//   roTypesController.exportExcel
// );

// /**
//  * @swagger
//  * /ro-types/import:
//  *   get:
//  *     summary: Download roTypes import template
//  *     description: |
//  *       Download a CSV or Excel template (header + sample row) for bulk roTypes import.
//  *       Requires `import` permission on Ro_types Management (`/admin/ro-types`).
//  *
//  *       **Columns:** `name`, `status`
//  *       **Upsert key:** `name`
//  *
//  *       **Query:**
//  *       - `format` (string, optional): `csv` (default) or `xlsx`
//  *
//  *       **Response:** Template file download (binary, not encrypted).
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: format
//  *         required: false
//  *         schema:
//  *           type: string
//  *           enum: [csv, xlsx]
//  *           default: csv
//  *         description: Template file format
//  *     responses:
//  *       200:
//  *         description: Import template file
//  *         content:
//  *           text/csv:
//  *             schema:
//  *               type: string
//  *               format: binary
//  *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
//  *             schema:
//  *               type: string
//  *               format: binary
//  *       400:
//  *         $ref: '#/components/responses/BadRequestError'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       403:
//  *         $ref: '#/components/responses/ForbiddenError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  *   post:
//  *     summary: Import roTypes from CSV or Excel
//  *     description: |
//  *       Upsert roTypes from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
//  *       invalid rows are reported without failing the whole file.
//  *       Requires `import` permission on Ro_types Management (`/admin/ro-types`).
//  *       Maker-checker follows the existing roTypes create/update approval policy.
//  *
//  *       **Limits:** max 5 MB, max 5000 data rows.
//  *       **Upsert key:** `name`
//  *       **Columns:** `name`, `status`
//  *
//  *       **Request:** multipart/form-data with field `file`.
//  *
//  *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
//  *       `failed`, and `errors` (`row`, `message`).
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             required: [file]
//  *             properties:
//  *               file:
//  *                 type: string
//  *                 format: binary
//  *                 description: CSV or XLSX import file
//  *     responses:
//  *       200:
//  *         description: Import completed (may include partial row failures)
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       400:
//  *         $ref: '#/components/responses/BadRequestError'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       403:
//  *         $ref: '#/components/responses/ForbiddenError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.get(
//   '/import',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.IMPORT),
//   decryptCustomQueryParams,
//   validateRequest(importRoTypesTemplateSchema),
//   roTypesController.downloadImportTemplate
// );

// router.post(
//   '/import',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.IMPORT),
//   upload.importFile('file'),
//   roTypesController.importFile
// );


// /**
//  * @swagger
//  * /ro-types:
//  *   get:
//  *     summary: Get all roTypes
//  *     description: |
//  *       Retrieve roTypes with pagination and filtering.
//  *
//  *       **Query (encrypted):**
//  *       - Send only `?request_data=<encrypted token>`.
//  *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
//  *         - `page` (integer, optional): Page number (default 1)
//  *         - `limit` (integer, optional): Items per page (default 10)
//  *         - `search` (string, optional): Search by name
//  *         - `status` (string, optional): `active` or `inactive`
//  *         - `sort_by` (string, optional): `id`, `name`, `created_at`, `updated_at`
//  *         - `sort_order` (string, optional): `ASC` or `DESC`
//  *
//  *       **Response (encrypted):**
//  *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: query
//  *         name: request_data
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: Encrypted query payload from POST /custom-crypto/encrypt
//  *     responses:
//  *       200:
//  *         description: Ro_types retrieved successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       400:
//  *         $ref: '#/components/responses/BadRequestError'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.get(
//   '/',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.VIEW),
//   attachPermissions(MenuRoute.RO_TYPES),
//   decryptCustomQueryParams,
//   validateRequest(listRoTypesSchema),
//   roTypesController.findAll
// );


// /**
//  * @swagger
//  * /ro-types/{id}:
//  *   get:
//  *     summary: Get roTypes by ID
//  *     description: |
//  *       Retrieve a roTypes by its ID.
//  *
//  *       **Response (encrypted):**
//  *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: integer
//  *         description: RoTypes ID
//  *     responses:
//  *       200:
//  *         description: RoTypes retrieved successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       404:
//  *         $ref: '#/components/responses/NotFoundError'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.get(
//   '/:id',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.VIEW),
//   attachPermissions(MenuRoute.RO_TYPES),
//   validateRequest(getRoTypesByIdSchema),
//   roTypesController.findById
// );

// /**
//  * @swagger
//  * /ro-types:
//  *   post:
//  *     summary: Create a new roTypes
//  *     description: |
//  *       Create a new roTypes.
//  *
//  *       **Request body (encrypted):**
//  *       - Send `{ "request_data": "<encrypted token>" }` only.
//  *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
//  *         - `name` (string, required): RoTypes name
//  *         - `status` (string, optional): `active` or `inactive`
//  *
//  *       **Response (encrypted):**
//  *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             $ref: '#/components/schemas/EncryptedRequestBody'
//  *     responses:
//  *       201:
//  *         description: RoTypes created successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       400:
//  *         $ref: '#/components/responses/BadRequestError'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       409:
//  *         $ref: '#/components/responses/ConflictError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.post(
//   '/',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.ADD),
//   decryptCustomRequestBody,
//   validateRequest(createRoTypesSchema),
//   roTypesController.create
// );

// /**
//  * @swagger
//  * /ro-types/{id}:
//  *   put:
//  *     summary: Update a roTypes
//  *     description: |
//  *       Update an existing roTypes.
//  *
//  *       **Request body (encrypted):**
//  *       - Send `{ "request_data": "<encrypted token>" }` only.
//  *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
//  *         - `name` (string, optional): RoTypes name
//  *         - `status` (string, optional): `active` or `inactive`
//  *
//  *       **Response (encrypted):**
//  *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: integer
//  *         description: RoTypes ID
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             $ref: '#/components/schemas/EncryptedRequestBody'
//  *     responses:
//  *       200:
//  *         description: RoTypes updated successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       400:
//  *         $ref: '#/components/responses/BadRequestError'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       404:
//  *         $ref: '#/components/responses/NotFoundError'
//  *       409:
//  *         $ref: '#/components/responses/ConflictError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.put(
//   '/:id',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.EDIT),
//   decryptCustomRequestBody,
//   validateRequest(updateRoTypesSchema),
//   roTypesController.update
// );

// registerEntityStatusRoutes(
//   router,
//   MenuRoute.RO_TYPES,
//   updateRoTypesStatusSchema,
//   roTypesController.updateStatus,
//   [decryptCustomRequestBody]
// );

// /**
//  * @swagger
//  * /ro-types/{id}:
//  *   delete:
//  *     summary: Delete a roTypes (soft delete)
//  *     description: |
//  *       Soft delete a roTypes by setting deleted_at.
//  *
//  *       **Response (encrypted):**
//  *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
//  *     tags:
//  *       - Ro_types
//  *     security:
//  *       - apiKey: []
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: integer
//  *         description: RoTypes ID
//  *     responses:
//  *       200:
//  *         description: RoTypes deleted successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EncryptedJsonResponse'
//  *       401:
//  *         $ref: '#/components/responses/UnauthorizedError'
//  *       404:
//  *         $ref: '#/components/responses/NotFoundError'
//  *       500:
//  *         $ref: '#/components/responses/InternalServerError'
//  */
// router.delete(
//   '/:id',
//   authenticate,
//   requirePermission(MenuRoute.RO_TYPES, PermissionAction.DELETE),
//   validateRequest(deleteRoTypesSchema),
//   roTypesController.delete
// );

export default router;
