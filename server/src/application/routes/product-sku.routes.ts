
import {
  createProductSkuSchema,
  updateProductSkuSchema,
  getProductSkuByIdSchema,
  deleteProductSkuSchema,
  listProductSkusSchema,
  exportProductSkusSchema,
  importProductSkuTemplateSchema,

} from '@application/validations/product-sku.schema';
import { updateProductSkuStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import productSkuController from '@controllers/product-sku.controller';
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
 * /product-skus/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a productSku approval request
 *     description: |
 *       Approve a pending productSku create/update/delete request and apply the changes.
 *       Requires `approval` permission on ProductSku Management (`/admin/product-skus`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ProductSku approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: ProductSku approval request approved successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  productSkuController.approveApproval
);

/**
 * @swagger
 * /product-skus/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a productSku approval request
 *     description: |
 *       Reject a pending productSku create/update/delete request.
 *       Requires `approval` permission on ProductSku Management (`/admin/product-skus`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ProductSku approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: ProductSku approval request rejected successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  productSkuController.rejectApproval
);

/**
 * @swagger
 * /product-skus/active/list:
 *   get:
 *     summary: Get all active productSkus
 *     description: |
 *       Retrieve active productSkus with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by sku_name or sku_id or category or details or start_date or end_date or size_variant or recipe_name or store_availability
 *         - `sort_by` (string, optional): `id`, `sku_name`, `sku_id`, `category`, `details`, `start_date`, `end_date`, `size_variant`, `recipe_name`, `base_price`, `store_availability`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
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
 *         description: Active productSkus retrieved successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.PRODUCT_SKUS),
  decryptCustomQueryParams,
  validateRequest(listProductSkusSchema),
  productSkuController.findAllActive
);

/**
 * @swagger
 * /product-skus/export/excel:
 *   get:
 *     summary: Export productSkus to Excel
 *     description: |
 *       Export filtered productSku data as an Excel (.xlsx) file.
 *       Supports the same filters as the productSku list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by sku_name or sku_id or category or details or start_date or end_date or size_variant or recipe_name or store_availability
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `sku_name`, `sku_id`, `category`, `details`, `start_date`, `end_date`, `size_variant`, `recipe_name`, `base_price`, `store_availability`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - ProductSkus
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportProductSkusSchema),
  productSkuController.exportExcel
);

/**
 * @swagger
 * /product-skus/import:
 *   get:
 *     summary: Download productSku import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk productSku import.
 *       Requires `import` permission on ProductSku Management (`/admin/product-skus`).
 *
 *       **Columns:** `sku_name`, `sku_id`, `category`, `details`, `start_date`, `end_date`, `size_variant`, `recipe_name`, `base_price`, `store_availability`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - ProductSkus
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
 *     summary: Import productSkus from CSV or Excel
 *     description: |
 *       Upsert productSkus from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on ProductSku Management (`/admin/product-skus`).
 *       Maker-checker follows the existing productSku create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `sku_name`, `sku_id`, `category`, `details`, `start_date`, `end_date`, `size_variant`, `recipe_name`, `base_price`, `store_availability`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - ProductSkus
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importProductSkuTemplateSchema),
  productSkuController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.IMPORT),
  upload.importFile('file'),
  productSkuController.importFile
);


/**
 * @swagger
 * /product-skus:
 *   get:
 *     summary: Get all productSkus
 *     description: |
 *       Retrieve productSkus with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by sku_name or sku_id or category or details or start_date or end_date or size_variant or recipe_name or store_availability
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `sku_name`, `sku_id`, `category`, `details`, `start_date`, `end_date`, `size_variant`, `recipe_name`, `base_price`, `store_availability`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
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
 *         description: ProductSkus retrieved successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.PRODUCT_SKUS),
  decryptCustomQueryParams,
  validateRequest(listProductSkusSchema),
  productSkuController.findAll
);


/**
 * @swagger
 * /product-skus/{id}:
 *   get:
 *     summary: Get productSku by ID
 *     description: |
 *       Retrieve a productSku by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ProductSku ID
 *     responses:
 *       200:
 *         description: ProductSku retrieved successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.PRODUCT_SKUS),
  validateRequest(getProductSkuByIdSchema),
  productSkuController.findById
);

/**
 * @swagger
 * /product-skus:
 *   post:
 *     summary: Create a new productSku
 *     description: |
 *       Create a new productSku.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `sku_name` (string, required): ProductSku sku name
 *         - `sku_id` (string, required): ProductSku sku id
 *         - `category` (string, required): ProductSku category
 *         - `details` (string, required): ProductSku details
 *         - `start_date` (string, required): ProductSku start date
 *         - `end_date` (string, required): ProductSku end date
 *         - `size_variant` (string, required): ProductSku size variant
 *         - `recipe_name` (string, required): ProductSku recipe name
 *         - `base_price` (integer, required): ProductSku base price
 *         - `store_availability` (string, required): ProductSku store availability
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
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
 *         description: ProductSku created successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createProductSkuSchema),
  productSkuController.create
);

/**
 * @swagger
 * /product-skus/{id}:
 *   put:
 *     summary: Update a productSku
 *     description: |
 *       Update an existing productSku.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `sku_name` (string, optional): ProductSku sku name
 *         - `sku_id` (string, optional): ProductSku sku id
 *         - `category` (string, optional): ProductSku category
 *         - `details` (string, optional): ProductSku details
 *         - `start_date` (string, optional): ProductSku start date
 *         - `end_date` (string, optional): ProductSku end date
 *         - `size_variant` (string, optional): ProductSku size variant
 *         - `recipe_name` (string, optional): ProductSku recipe name
 *         - `base_price` (integer, optional): ProductSku base price
 *         - `store_availability` (string, optional): ProductSku store availability
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ProductSku ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: ProductSku updated successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateProductSkuSchema),
  productSkuController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.PRODUCT_SKUS,
  updateProductSkuStatusSchema,
  productSkuController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /product-skus/{id}:
 *   delete:
 *     summary: Delete a productSku (soft delete)
 *     description: |
 *       Soft delete a productSku by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ProductSkus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ProductSku ID
 *     responses:
 *       200:
 *         description: ProductSku deleted successfully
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
  requirePermission(MenuRoute.PRODUCT_SKUS, PermissionAction.DELETE),
  validateRequest(deleteProductSkuSchema),
  productSkuController.delete
);

export default router;
