
import {
  createSkuSchema,
  updateSkuSchema,
  getSkuByIdSchema,
  deleteSkuSchema,
  listSkusSchema,
  exportSkusSchema,
  importSkuTemplateSchema,

} from '@application/validations/sku-master.schema';
import { updateSkuStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import skuMasterController from '@controllers/sku-master.controller';
import { MenuRoute, PermissionAction } from '@application/constants';
import { registerEntityStatusRoutes } from './entity-status.routes';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import {
  decryptCustomRequestBody,
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { upload } from '@middleware/upload.middleware';
import { Router } from 'express';

const router = Router();

router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /skus/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a sku approval request
 *     description: |
 *       Approve a pending sku create/update/delete request and apply the changes.
 *       Requires `approval` permission on Sku Management (`/admin/skus`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Sku approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Sku approval request approved successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  skuMasterController.approveApproval
);

/**
 * @swagger
 * /skus/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a sku approval request
 *     description: |
 *       Reject a pending sku create/update/delete request.
 *       Requires `approval` permission on Sku Management (`/admin/skus`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid name" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Sku approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Sku approval request rejected successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  skuMasterController.rejectApproval
);

/**
 * @swagger
 * /skus/active/list:
 *   get:
 *     summary: Get active skus
 *     description: |
 *       Retrieve active skus with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or description
 *         - `sort_by` (string, optional): `id`, `name`, `default_recipe_id`, `description`, `image_id1`, `image_id2`, `image_id3`, `sku_type`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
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
 *         description: Active skus retrieved successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.SKUS),
  decryptCustomQueryParams,
  validateRequest(listSkusSchema),
  skuMasterController.findAllActive
);

/**
 * @swagger
 * /skus/export/excel:
 *   get:
 *     summary: Export skus to Excel
 *     description: |
 *       Export filtered sku data as an Excel (.xlsx) file.
 *       Supports the same filters as the sku list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by name or description
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `name`, `default_recipe_id`, `description`, `image_id1`, `image_id2`, `image_id3`, `sku_type`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - Skus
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
  requirePermission(MenuRoute.SKUS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportSkusSchema),
  skuMasterController.exportExcel
);

/**
 * @swagger
 * /skus/import:
 *   get:
 *     summary: Download sku import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk sku import.
 *       Requires `import` permission on Sku Management (`/admin/skus`).
 *
 *       **Columns:** `name`, `version`, `recipe_name`, `recipe_preparation`, `default_recipe_id`, `description`, `image_id1`, `image_id2`, `image_id3`, `sku_type`, `status`
 *       **Upsert key:** `name`
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - Skus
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
 *     summary: Import skus from CSV or Excel
 *     description: |
 *       Upsert skus from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on Sku Management (`/admin/skus`).
 *       Maker-checker follows the existing sku create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** `name`
 *       **Columns:** `name`, `version`, `recipe_name`, `recipe_preparation`, `default_recipe_id`, `description`, `image_id1`, `image_id2`, `image_id3`, `sku_type`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - Skus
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
  requirePermission(MenuRoute.SKUS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importSkuTemplateSchema),
  skuMasterController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.SKUS, PermissionAction.IMPORT),
  upload.importFile('file'),
  skuMasterController.importFile
);


/**
 * @swagger
 * /skus:
 *   get:
 *     summary: Get all skus
 *     description: |
 *       Retrieve skus with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or description
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `name`, `default_recipe_id`, `description`, `image_id1`, `image_id2`, `image_id3`, `sku_type`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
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
 *         description: Skus retrieved successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.SKUS),
  decryptCustomQueryParams,
  validateRequest(listSkusSchema),
  skuMasterController.findAll
);


/**
 * @swagger
 * /skus/{id}:
 *   get:
 *     summary: Get sku by ID
 *     description: |
 *       Retrieve a sku by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Sku ID
 *     responses:
 *       200:
 *         description: Sku retrieved successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.SKUS),
  validateRequest(getSkuByIdSchema),
  skuMasterController.findById
);

/**
 * @swagger
 * /skus:
 *   post:
 *     summary: Create a new sku
 *     description: |
 *       Create a new sku and its initial recipe in one request. Maker-checker applies both
 *       SKU and Recipe changes under a single SKU approval.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, required): Sku name
 *         - `version` (string, required): Recipe version
 *         - `recipe_name` (string, required): Recipe name
 *         - `recipe_preparation` (string, required): Recipe preparation text
 *         - `default_recipe_id` (integer|null, optional): Sku default recipe id
 *         - `description` (string, optional): Sku description
 *         - `image_id1` (integer|null, optional): ImageLibrary id
 *         - `image_id2` (integer|null, optional): ImageLibrary id
 *         - `image_id3` (integer|null, optional): ImageLibrary id
 *         - `sku_type` (object|null, optional): Sku sku type
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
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
 *         description: Sku created successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createSkuSchema),
  skuMasterController.create
);

/**
 * @swagger
 * /skus/{id}:
 *   put:
 *     summary: Update a sku
 *     description: |
 *       Update an existing sku and optionally an owned recipe in one request. When any recipe
 *       field is sent, `recipe_id` is required and must belong to this SKU. Maker-checker applies
 *       both under a single SKU approval.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, optional): Sku name
 *         - `recipe_id` (integer, optional): Target recipe ID (required when updating recipe fields)
 *         - `version` (string, optional): Recipe version
 *         - `recipe_name` (string, optional): Recipe name
 *         - `recipe_preparation` (string, optional): Recipe preparation text
 *         - `recipe_status` (string, optional): Recipe status (`active` or `inactive`)
 *         - `default_recipe_id` (integer|null, optional): Sku default recipe id
 *         - `description` (string, optional): Sku description
 *         - `image_id1` (integer|null, optional): ImageLibrary id
 *         - `image_id2` (integer|null, optional): ImageLibrary id
 *         - `image_id3` (integer|null, optional): ImageLibrary id
 *         - `sku_type` (object|null, optional): Sku sku type
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Sku ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Sku updated successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateSkuSchema),
  skuMasterController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.SKUS,
  updateSkuStatusSchema,
  skuMasterController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /skus/{id}:
 *   delete:
 *     summary: Delete a sku (soft delete)
 *     description: |
 *       Soft delete a sku by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Skus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Sku ID
 *     responses:
 *       200:
 *         description: Sku deleted successfully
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
  requirePermission(MenuRoute.SKUS, PermissionAction.DELETE),
  validateRequest(deleteSkuSchema),
  skuMasterController.delete
);

export default router;
