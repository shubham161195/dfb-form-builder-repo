
import {
  createPricePlanSchema,
  updatePricePlanSchema,
  getPricePlanByIdSchema,
  deletePricePlanSchema,
  listPricePlansSchema,
  exportPricePlansSchema,
  importPricePlanTemplateSchema,

} from '@application/validations/price-plan.schema';
import { updatePricePlanStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import pricePlanController from '@controllers/price-plan.controller';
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
 * /price-plans/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a pricePlan approval request
 *     description: |
 *       Approve a pending pricePlan create/update/delete request and apply the changes.
 *       Requires `approval` permission on PricePlan Management (`/admin/price-plans`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: PricePlan approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: PricePlan approval request approved successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  pricePlanController.approveApproval
);

/**
 * @swagger
 * /price-plans/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a pricePlan approval request
 *     description: |
 *       Reject a pending pricePlan create/update/delete request.
 *       Requires `approval` permission on PricePlan Management (`/admin/price-plans`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: PricePlan approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: PricePlan approval request rejected successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  pricePlanController.rejectApproval
);

/**
 * @swagger
 * /price-plans/active/list:
 *   get:
 *     summary: Get all active pricePlans
 *     description: |
 *       Retrieve active pricePlans with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by sku_name or cluster_name or channel or region or store_name or start_date or end_date
 *         - `sort_by` (string, optional): `id`, `sku_name`, `cluster_name`, `base_price`, `channel`, `region`, `store_name`, `promo_price`, `start_date`, `end_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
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
 *         description: Active pricePlans retrieved successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.PRICE_PLANS),
  decryptCustomQueryParams,
  validateRequest(listPricePlansSchema),
  pricePlanController.findAllActive
);

/**
 * @swagger
 * /price-plans/export/excel:
 *   get:
 *     summary: Export pricePlans to Excel
 *     description: |
 *       Export filtered pricePlan data as an Excel (.xlsx) file.
 *       Supports the same filters as the pricePlan list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by sku_name or cluster_name or channel or region or store_name or start_date or end_date
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `sku_name`, `cluster_name`, `base_price`, `channel`, `region`, `store_name`, `promo_price`, `start_date`, `end_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - PricePlans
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportPricePlansSchema),
  pricePlanController.exportExcel
);

/**
 * @swagger
 * /price-plans/import:
 *   get:
 *     summary: Download pricePlan import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk pricePlan import.
 *       Requires `import` permission on PricePlan Management (`/admin/price-plans`).
 *
 *       **Columns:** `sku_name`, `cluster_name`, `base_price`, `channel`, `region`, `store_name`, `promo_price`, `start_date`, `end_date`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - PricePlans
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
 *     summary: Import pricePlans from CSV or Excel
 *     description: |
 *       Upsert pricePlans from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on PricePlan Management (`/admin/price-plans`).
 *       Maker-checker follows the existing pricePlan create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `sku_name`, `cluster_name`, `base_price`, `channel`, `region`, `store_name`, `promo_price`, `start_date`, `end_date`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - PricePlans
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importPricePlanTemplateSchema),
  pricePlanController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.IMPORT),
  upload.importFile('file'),
  pricePlanController.importFile
);


/**
 * @swagger
 * /price-plans:
 *   get:
 *     summary: Get all pricePlans
 *     description: |
 *       Retrieve pricePlans with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by sku_name or cluster_name or channel or region or store_name or start_date or end_date
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `sku_name`, `cluster_name`, `base_price`, `channel`, `region`, `store_name`, `promo_price`, `start_date`, `end_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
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
 *         description: PricePlans retrieved successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.PRICE_PLANS),
  decryptCustomQueryParams,
  validateRequest(listPricePlansSchema),
  pricePlanController.findAll
);


/**
 * @swagger
 * /price-plans/{id}:
 *   get:
 *     summary: Get pricePlan by ID
 *     description: |
 *       Retrieve a pricePlan by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: PricePlan ID
 *     responses:
 *       200:
 *         description: PricePlan retrieved successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.PRICE_PLANS),
  validateRequest(getPricePlanByIdSchema),
  pricePlanController.findById
);

/**
 * @swagger
 * /price-plans:
 *   post:
 *     summary: Create a new pricePlan
 *     description: |
 *       Create a new pricePlan.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `sku_name` (string, required): PricePlan sku name
 *         - `cluster_name` (string, required): PricePlan cluster name
 *         - `base_price` (integer, required): PricePlan base price
 *         - `channel` (string, required): PricePlan channel
 *         - `region` (string, required): PricePlan region
 *         - `store_name` (string, required): PricePlan store name
 *         - `promo_price` (integer, required): PricePlan promo price
 *         - `start_date` (string, required): PricePlan start date
 *         - `end_date` (string, required): PricePlan end date
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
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
 *         description: PricePlan created successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createPricePlanSchema),
  pricePlanController.create
);

/**
 * @swagger
 * /price-plans/{id}:
 *   put:
 *     summary: Update a pricePlan
 *     description: |
 *       Update an existing pricePlan.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `sku_name` (string, optional): PricePlan sku name
 *         - `cluster_name` (string, optional): PricePlan cluster name
 *         - `base_price` (integer, optional): PricePlan base price
 *         - `channel` (string, optional): PricePlan channel
 *         - `region` (string, optional): PricePlan region
 *         - `store_name` (string, optional): PricePlan store name
 *         - `promo_price` (integer, optional): PricePlan promo price
 *         - `start_date` (string, optional): PricePlan start date
 *         - `end_date` (string, optional): PricePlan end date
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: PricePlan ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: PricePlan updated successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updatePricePlanSchema),
  pricePlanController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.PRICE_PLANS,
  updatePricePlanStatusSchema,
  pricePlanController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /price-plans/{id}:
 *   delete:
 *     summary: Delete a pricePlan (soft delete)
 *     description: |
 *       Soft delete a pricePlan by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - PricePlans
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: PricePlan ID
 *     responses:
 *       200:
 *         description: PricePlan deleted successfully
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
  requirePermission(MenuRoute.PRICE_PLANS, PermissionAction.DELETE),
  validateRequest(deletePricePlanSchema),
  pricePlanController.delete
);

export default router;
