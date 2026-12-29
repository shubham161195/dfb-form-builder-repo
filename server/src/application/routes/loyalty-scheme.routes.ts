
import {
  createLoyaltySchemeSchema,
  updateLoyaltySchemeSchema,
  getLoyaltySchemeByIdSchema,
  deleteLoyaltySchemeSchema,
  listLoyaltySchemesSchema,
  exportLoyaltySchemesSchema,
  importLoyaltySchemeTemplateSchema,

} from '@application/validations/loyalty-scheme.schema';
import { updateLoyaltySchemeStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import loyaltySchemeController from '@controllers/loyalty-scheme.controller';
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
 * /loyalty-schemes/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a loyaltyScheme approval request
 *     description: |
 *       Approve a pending loyaltyScheme create/update/delete request and apply the changes.
 *       Requires `approval` permission on LoyaltyScheme Management (`/admin/loyalty-schemes`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: LoyaltyScheme approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: LoyaltyScheme approval request approved successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  loyaltySchemeController.approveApproval
);

/**
 * @swagger
 * /loyalty-schemes/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a loyaltyScheme approval request
 *     description: |
 *       Reject a pending loyaltyScheme create/update/delete request.
 *       Requires `approval` permission on LoyaltyScheme Management (`/admin/loyalty-schemes`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: LoyaltyScheme approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: LoyaltyScheme approval request rejected successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  loyaltySchemeController.rejectApproval
);

/**
 * @swagger
 * /loyalty-schemes/active/list:
 *   get:
 *     summary: Get all active loyaltySchemes
 *     description: |
 *       Retrieve active loyaltySchemes with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by customer_name or tier_name or email or phone or loyalty_number or offer_name or city or start_date or end_date
 *         - `sort_by` (string, optional): `id`, `customer_name`, `tier_name`, `email`, `phone`, `loyalty_number`, `points_per_hundred`, `spend_threshold`, `offer_name`, `city`, `start_date`, `end_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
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
 *         description: Active loyaltySchemes retrieved successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.LOYALTY_SCHEMES),
  decryptCustomQueryParams,
  validateRequest(listLoyaltySchemesSchema),
  loyaltySchemeController.findAllActive
);

/**
 * @swagger
 * /loyalty-schemes/export/excel:
 *   get:
 *     summary: Export loyaltySchemes to Excel
 *     description: |
 *       Export filtered loyaltyScheme data as an Excel (.xlsx) file.
 *       Supports the same filters as the loyaltyScheme list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by customer_name or tier_name or email or phone or loyalty_number or offer_name or city or start_date or end_date
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `customer_name`, `tier_name`, `email`, `phone`, `loyalty_number`, `points_per_hundred`, `spend_threshold`, `offer_name`, `city`, `start_date`, `end_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - LoyaltySchemes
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportLoyaltySchemesSchema),
  loyaltySchemeController.exportExcel
);

/**
 * @swagger
 * /loyalty-schemes/import:
 *   get:
 *     summary: Download loyaltyScheme import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk loyaltyScheme import.
 *       Requires `import` permission on LoyaltyScheme Management (`/admin/loyalty-schemes`).
 *
 *       **Columns:** `customer_name`, `tier_name`, `email`, `phone`, `loyalty_number`, `points_per_hundred`, `spend_threshold`, `offer_name`, `city`, `start_date`, `end_date`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - LoyaltySchemes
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
 *     summary: Import loyaltySchemes from CSV or Excel
 *     description: |
 *       Upsert loyaltySchemes from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on LoyaltyScheme Management (`/admin/loyalty-schemes`).
 *       Maker-checker follows the existing loyaltyScheme create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `customer_name`, `tier_name`, `email`, `phone`, `loyalty_number`, `points_per_hundred`, `spend_threshold`, `offer_name`, `city`, `start_date`, `end_date`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - LoyaltySchemes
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importLoyaltySchemeTemplateSchema),
  loyaltySchemeController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.IMPORT),
  upload.importFile('file'),
  loyaltySchemeController.importFile
);


/**
 * @swagger
 * /loyalty-schemes:
 *   get:
 *     summary: Get all loyaltySchemes
 *     description: |
 *       Retrieve loyaltySchemes with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by customer_name or tier_name or email or phone or loyalty_number or offer_name or city or start_date or end_date
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `customer_name`, `tier_name`, `email`, `phone`, `loyalty_number`, `points_per_hundred`, `spend_threshold`, `offer_name`, `city`, `start_date`, `end_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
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
 *         description: LoyaltySchemes retrieved successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.LOYALTY_SCHEMES),
  decryptCustomQueryParams,
  validateRequest(listLoyaltySchemesSchema),
  loyaltySchemeController.findAll
);


/**
 * @swagger
 * /loyalty-schemes/{id}:
 *   get:
 *     summary: Get loyaltyScheme by ID
 *     description: |
 *       Retrieve a loyaltyScheme by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: LoyaltyScheme ID
 *     responses:
 *       200:
 *         description: LoyaltyScheme retrieved successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.LOYALTY_SCHEMES),
  validateRequest(getLoyaltySchemeByIdSchema),
  loyaltySchemeController.findById
);

/**
 * @swagger
 * /loyalty-schemes:
 *   post:
 *     summary: Create a new loyaltyScheme
 *     description: |
 *       Create a new loyaltyScheme.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `customer_name` (string, required): LoyaltyScheme customer name
 *         - `tier_name` (string, required): LoyaltyScheme tier name
 *         - `email` (string, required): LoyaltyScheme email
 *         - `phone` (string, required): LoyaltyScheme phone
 *         - `loyalty_number` (string, required): LoyaltyScheme loyalty number
 *         - `points_per_hundred` (integer, required): LoyaltyScheme points per hundred
 *         - `spend_threshold` (integer, required): LoyaltyScheme spend threshold
 *         - `offer_name` (string, required): LoyaltyScheme offer name
 *         - `city` (string, required): LoyaltyScheme city
 *         - `start_date` (string, required): LoyaltyScheme start date
 *         - `end_date` (string, required): LoyaltyScheme end date
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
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
 *         description: LoyaltyScheme created successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createLoyaltySchemeSchema),
  loyaltySchemeController.create
);

/**
 * @swagger
 * /loyalty-schemes/{id}:
 *   put:
 *     summary: Update a loyaltyScheme
 *     description: |
 *       Update an existing loyaltyScheme.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `customer_name` (string, optional): LoyaltyScheme customer name
 *         - `tier_name` (string, optional): LoyaltyScheme tier name
 *         - `email` (string, optional): LoyaltyScheme email
 *         - `phone` (string, optional): LoyaltyScheme phone
 *         - `loyalty_number` (string, optional): LoyaltyScheme loyalty number
 *         - `points_per_hundred` (integer, optional): LoyaltyScheme points per hundred
 *         - `spend_threshold` (integer, optional): LoyaltyScheme spend threshold
 *         - `offer_name` (string, optional): LoyaltyScheme offer name
 *         - `city` (string, optional): LoyaltyScheme city
 *         - `start_date` (string, optional): LoyaltyScheme start date
 *         - `end_date` (string, optional): LoyaltyScheme end date
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: LoyaltyScheme ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: LoyaltyScheme updated successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateLoyaltySchemeSchema),
  loyaltySchemeController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.LOYALTY_SCHEMES,
  updateLoyaltySchemeStatusSchema,
  loyaltySchemeController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /loyalty-schemes/{id}:
 *   delete:
 *     summary: Delete a loyaltyScheme (soft delete)
 *     description: |
 *       Soft delete a loyaltyScheme by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - LoyaltySchemes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: LoyaltyScheme ID
 *     responses:
 *       200:
 *         description: LoyaltyScheme deleted successfully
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
  requirePermission(MenuRoute.LOYALTY_SCHEMES, PermissionAction.DELETE),
  validateRequest(deleteLoyaltySchemeSchema),
  loyaltySchemeController.delete
);

export default router;
