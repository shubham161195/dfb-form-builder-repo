
import {
  createCentralVendorSchema,
  updateCentralVendorSchema,
  getCentralVendorByIdSchema,
  deleteCentralVendorSchema,
  listCentralVendorsSchema,
  exportCentralVendorsSchema,
  importCentralVendorTemplateSchema,

} from '@application/validations/central-vendor.schema';
import { updateCentralVendorStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import centralVendorController from '@controllers/central-vendor.controller';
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
 * /central-vendors/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a centralVendor approval request
 *     description: |
 *       Approve a pending centralVendor create/update/delete request and apply the changes.
 *       Requires `approval` permission on CentralVendor Management (`/admin/central-vendors`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: CentralVendor approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: CentralVendor approval request approved successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  centralVendorController.approveApproval
);

/**
 * @swagger
 * /central-vendors/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a centralVendor approval request
 *     description: |
 *       Reject a pending centralVendor create/update/delete request.
 *       Requires `approval` permission on CentralVendor Management (`/admin/central-vendors`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: CentralVendor approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: CentralVendor approval request rejected successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  centralVendorController.rejectApproval
);

/**
 * @swagger
 * /central-vendors/active/list:
 *   get:
 *     summary: Get all active centralVendors
 *     description: |
 *       Retrieve active centralVendors with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by vendor_name or vendor_id or contact_person or email or phone or gst_number or bank_account or address or compliance_document or contract_reference or sku_mapping
 *         - `sort_by` (string, optional): `id`, `vendor_name`, `vendor_id`, `contact_person`, `email`, `phone`, `gst_number`, `bank_account`, `address`, `compliance_document`, `contract_reference`, `sku_mapping`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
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
 *         description: Active centralVendors retrieved successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.CENTRAL_VENDORS),
  decryptCustomQueryParams,
  validateRequest(listCentralVendorsSchema),
  centralVendorController.findAllActive
);

/**
 * @swagger
 * /central-vendors/export/excel:
 *   get:
 *     summary: Export centralVendors to Excel
 *     description: |
 *       Export filtered centralVendor data as an Excel (.xlsx) file.
 *       Supports the same filters as the centralVendor list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by vendor_name or vendor_id or contact_person or email or phone or gst_number or bank_account or address or compliance_document or contract_reference or sku_mapping
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `vendor_name`, `vendor_id`, `contact_person`, `email`, `phone`, `gst_number`, `bank_account`, `address`, `compliance_document`, `contract_reference`, `sku_mapping`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - CentralVendors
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportCentralVendorsSchema),
  centralVendorController.exportExcel
);

/**
 * @swagger
 * /central-vendors/import:
 *   get:
 *     summary: Download centralVendor import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk centralVendor import.
 *       Requires `import` permission on CentralVendor Management (`/admin/central-vendors`).
 *
 *       **Columns:** `vendor_name`, `vendor_id`, `contact_person`, `email`, `phone`, `gst_number`, `bank_account`, `address`, `compliance_document`, `contract_reference`, `sku_mapping`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - CentralVendors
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
 *     summary: Import centralVendors from CSV or Excel
 *     description: |
 *       Upsert centralVendors from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on CentralVendor Management (`/admin/central-vendors`).
 *       Maker-checker follows the existing centralVendor create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `vendor_name`, `vendor_id`, `contact_person`, `email`, `phone`, `gst_number`, `bank_account`, `address`, `compliance_document`, `contract_reference`, `sku_mapping`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - CentralVendors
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importCentralVendorTemplateSchema),
  centralVendorController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.IMPORT),
  upload.importFile('file'),
  centralVendorController.importFile
);


/**
 * @swagger
 * /central-vendors:
 *   get:
 *     summary: Get all centralVendors
 *     description: |
 *       Retrieve centralVendors with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by vendor_name or vendor_id or contact_person or email or phone or gst_number or bank_account or address or compliance_document or contract_reference or sku_mapping
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `vendor_name`, `vendor_id`, `contact_person`, `email`, `phone`, `gst_number`, `bank_account`, `address`, `compliance_document`, `contract_reference`, `sku_mapping`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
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
 *         description: CentralVendors retrieved successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.CENTRAL_VENDORS),
  decryptCustomQueryParams,
  validateRequest(listCentralVendorsSchema),
  centralVendorController.findAll
);


/**
 * @swagger
 * /central-vendors/{id}:
 *   get:
 *     summary: Get centralVendor by ID
 *     description: |
 *       Retrieve a centralVendor by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: CentralVendor ID
 *     responses:
 *       200:
 *         description: CentralVendor retrieved successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.CENTRAL_VENDORS),
  validateRequest(getCentralVendorByIdSchema),
  centralVendorController.findById
);

/**
 * @swagger
 * /central-vendors:
 *   post:
 *     summary: Create a new centralVendor
 *     description: |
 *       Create a new centralVendor.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `vendor_name` (string, required): CentralVendor vendor name
 *         - `vendor_id` (string, required): CentralVendor vendor id
 *         - `contact_person` (string, required): CentralVendor contact person
 *         - `email` (string, required): CentralVendor email
 *         - `phone` (string, required): CentralVendor phone
 *         - `gst_number` (string, required): CentralVendor gst number
 *         - `bank_account` (string, required): CentralVendor bank account
 *         - `address` (string, required): CentralVendor address
 *         - `compliance_document` (string, required): CentralVendor compliance document
 *         - `contract_reference` (string, required): CentralVendor contract reference
 *         - `sku_mapping` (string, required): CentralVendor sku mapping
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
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
 *         description: CentralVendor created successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createCentralVendorSchema),
  centralVendorController.create
);

/**
 * @swagger
 * /central-vendors/{id}:
 *   put:
 *     summary: Update a centralVendor
 *     description: |
 *       Update an existing centralVendor.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `vendor_name` (string, optional): CentralVendor vendor name
 *         - `vendor_id` (string, optional): CentralVendor vendor id
 *         - `contact_person` (string, optional): CentralVendor contact person
 *         - `email` (string, optional): CentralVendor email
 *         - `phone` (string, optional): CentralVendor phone
 *         - `gst_number` (string, optional): CentralVendor gst number
 *         - `bank_account` (string, optional): CentralVendor bank account
 *         - `address` (string, optional): CentralVendor address
 *         - `compliance_document` (string, optional): CentralVendor compliance document
 *         - `contract_reference` (string, optional): CentralVendor contract reference
 *         - `sku_mapping` (string, optional): CentralVendor sku mapping
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: CentralVendor ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: CentralVendor updated successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateCentralVendorSchema),
  centralVendorController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.CENTRAL_VENDORS,
  updateCentralVendorStatusSchema,
  centralVendorController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /central-vendors/{id}:
 *   delete:
 *     summary: Delete a centralVendor (soft delete)
 *     description: |
 *       Soft delete a centralVendor by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CentralVendors
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: CentralVendor ID
 *     responses:
 *       200:
 *         description: CentralVendor deleted successfully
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
  requirePermission(MenuRoute.CENTRAL_VENDORS, PermissionAction.DELETE),
  validateRequest(deleteCentralVendorSchema),
  centralVendorController.delete
);

export default router;
