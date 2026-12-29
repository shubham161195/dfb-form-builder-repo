
import {
  createStoreStaffAccountSchema,
  updateStoreStaffAccountSchema,
  getStoreStaffAccountByIdSchema,
  deleteStoreStaffAccountSchema,
  listStoreStaffAccountsSchema,
  exportStoreStaffAccountsSchema,
  importStoreStaffAccountTemplateSchema,

} from '@application/validations/store-staff-account.schema';
import { updateStoreStaffAccountStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import storeStaffAccountController from '@controllers/store-staff-account.controller';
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
 * /store-staff-accounts/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a storeStaffAccount approval request
 *     description: |
 *       Approve a pending storeStaffAccount create/update/delete request and apply the changes.
 *       Requires `approval` permission on StoreStaffAccount Management (`/admin/store-staff-accounts`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreStaffAccount approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreStaffAccount approval request approved successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  storeStaffAccountController.approveApproval
);

/**
 * @swagger
 * /store-staff-accounts/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a storeStaffAccount approval request
 *     description: |
 *       Reject a pending storeStaffAccount create/update/delete request.
 *       Requires `approval` permission on StoreStaffAccount Management (`/admin/store-staff-accounts`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreStaffAccount approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreStaffAccount approval request rejected successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  storeStaffAccountController.rejectApproval
);

/**
 * @swagger
 * /store-staff-accounts/active/list:
 *   get:
 *     summary: Get all active storeStaffAccounts
 *     description: |
 *       Retrieve active storeStaffAccounts with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by staff_name or user_id or role_name or store_name or phone
 *         - `sort_by` (string, optional): `id`, `staff_name`, `user_id`, `role_name`, `store_name`, `phone`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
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
 *         description: Active storeStaffAccounts retrieved successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_STAFF_ACCOUNTS),
  decryptCustomQueryParams,
  validateRequest(listStoreStaffAccountsSchema),
  storeStaffAccountController.findAllActive
);

/**
 * @swagger
 * /store-staff-accounts/export/excel:
 *   get:
 *     summary: Export storeStaffAccounts to Excel
 *     description: |
 *       Export filtered storeStaffAccount data as an Excel (.xlsx) file.
 *       Supports the same filters as the storeStaffAccount list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by staff_name or user_id or role_name or store_name or phone
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `staff_name`, `user_id`, `role_name`, `store_name`, `phone`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - StoreStaffAccounts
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportStoreStaffAccountsSchema),
  storeStaffAccountController.exportExcel
);

/**
 * @swagger
 * /store-staff-accounts/import:
 *   get:
 *     summary: Download storeStaffAccount import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk storeStaffAccount import.
 *       Requires `import` permission on StoreStaffAccount Management (`/admin/store-staff-accounts`).
 *
 *       **Columns:** `staff_name`, `user_id`, `role_name`, `store_name`, `phone`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - StoreStaffAccounts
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
 *     summary: Import storeStaffAccounts from CSV or Excel
 *     description: |
 *       Upsert storeStaffAccounts from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on StoreStaffAccount Management (`/admin/store-staff-accounts`).
 *       Maker-checker follows the existing storeStaffAccount create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `staff_name`, `user_id`, `role_name`, `store_name`, `phone`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - StoreStaffAccounts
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importStoreStaffAccountTemplateSchema),
  storeStaffAccountController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.IMPORT),
  upload.importFile('file'),
  storeStaffAccountController.importFile
);


/**
 * @swagger
 * /store-staff-accounts:
 *   get:
 *     summary: Get all storeStaffAccounts
 *     description: |
 *       Retrieve storeStaffAccounts with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by staff_name or user_id or role_name or store_name or phone
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `staff_name`, `user_id`, `role_name`, `store_name`, `phone`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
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
 *         description: StoreStaffAccounts retrieved successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_STAFF_ACCOUNTS),
  decryptCustomQueryParams,
  validateRequest(listStoreStaffAccountsSchema),
  storeStaffAccountController.findAll
);


/**
 * @swagger
 * /store-staff-accounts/{id}:
 *   get:
 *     summary: Get storeStaffAccount by ID
 *     description: |
 *       Retrieve a storeStaffAccount by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreStaffAccount ID
 *     responses:
 *       200:
 *         description: StoreStaffAccount retrieved successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_STAFF_ACCOUNTS),
  validateRequest(getStoreStaffAccountByIdSchema),
  storeStaffAccountController.findById
);

/**
 * @swagger
 * /store-staff-accounts:
 *   post:
 *     summary: Create a new storeStaffAccount
 *     description: |
 *       Create a new storeStaffAccount.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `staff_name` (string, required): StoreStaffAccount staff name
 *         - `user_id` (string, required): StoreStaffAccount user id
 *         - `role_name` (string, required): StoreStaffAccount role name
 *         - `store_name` (string, required): StoreStaffAccount store name
 *         - `phone` (string, required): StoreStaffAccount phone
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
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
 *         description: StoreStaffAccount created successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createStoreStaffAccountSchema),
  storeStaffAccountController.create
);

/**
 * @swagger
 * /store-staff-accounts/{id}:
 *   put:
 *     summary: Update a storeStaffAccount
 *     description: |
 *       Update an existing storeStaffAccount.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `staff_name` (string, optional): StoreStaffAccount staff name
 *         - `user_id` (string, optional): StoreStaffAccount user id
 *         - `role_name` (string, optional): StoreStaffAccount role name
 *         - `store_name` (string, optional): StoreStaffAccount store name
 *         - `phone` (string, optional): StoreStaffAccount phone
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreStaffAccount ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreStaffAccount updated successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateStoreStaffAccountSchema),
  storeStaffAccountController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.STORE_STAFF_ACCOUNTS,
  updateStoreStaffAccountStatusSchema,
  storeStaffAccountController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /store-staff-accounts/{id}:
 *   delete:
 *     summary: Delete a storeStaffAccount (soft delete)
 *     description: |
 *       Soft delete a storeStaffAccount by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreStaffAccounts
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreStaffAccount ID
 *     responses:
 *       200:
 *         description: StoreStaffAccount deleted successfully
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
  requirePermission(MenuRoute.STORE_STAFF_ACCOUNTS, PermissionAction.DELETE),
  validateRequest(deleteStoreStaffAccountSchema),
  storeStaffAccountController.delete
);

export default router;
