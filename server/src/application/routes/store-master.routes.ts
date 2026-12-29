
import {
  createStoreMasterSchema,
  updateStoreMasterSchema,
  getStoreMasterByIdSchema,
  deleteStoreMasterSchema,
  listStoreMastersSchema,
  exportStoreMastersSchema,
  importStoreMasterTemplateSchema,

} from '@application/validations/store-master.schema';
import { updateStoreMasterStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import storeMasterController from '@controllers/store-master.controller';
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
 * /store-masters/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a storeMaster approval request
 *     description: |
 *       Approve a pending storeMaster create/update/delete request and apply the changes.
 *       Requires `approval` permission on StoreMaster Management (`/admin/store-masters`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreMaster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreMaster approval request approved successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  storeMasterController.approveApproval
);

/**
 * @swagger
 * /store-masters/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a storeMaster approval request
 *     description: |
 *       Reject a pending storeMaster create/update/delete request.
 *       Requires `approval` permission on StoreMaster Management (`/admin/store-masters`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid bl_code" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreMaster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreMaster approval request rejected successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  storeMasterController.rejectApproval
);

/**
 * @swagger
 * /store-masters/active/list:
 *   get:
 *     summary: Get all active storeMasters
 *     description: |
 *       Retrieve active storeMasters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by store_type or store_name or store_owner_name or bl_code or email or phone or time_zone or store_format or opening_time or closing_time or gst_number or fssai_number or fssai_document or pincode or state or district or city or address or pricing_group or loyalty_eligibility or central_supplier or local_inventory_list or deactivation_document
 *         - `sort_by` (string, optional): `id`, `store_type`, `store_id`, `store_name`, `store_owner_name`, `bl_code`, `email`, `phone`, `time_zone`, `store_format`, `opening_time`, `closing_time`, `gst_number`, `fssai_number`, `fssai_document`, `compliance_documents`, `pincode`, `state`, `district`, `city`, `address`, `pricing_group`, `loyalty_eligibility`, `allowed_devices`, `central_supplier`, `local_inventory_list`, `deactivation_document`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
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
 *         description: Active storeMasters retrieved successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_MASTERS),
  decryptCustomQueryParams,
  validateRequest(listStoreMastersSchema),
  storeMasterController.findAllActive
);

/**
 * @swagger
 * /store-masters/export/excel:
 *   get:
 *     summary: Export storeMasters to Excel
 *     description: |
 *       Export filtered storeMaster data as an Excel (.xlsx) file.
 *       Supports the same filters as the storeMaster list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by store_type or store_name or store_owner_name or bl_code or email or phone or time_zone or store_format or opening_time or closing_time or gst_number or fssai_number or fssai_document or pincode or state or district or city or address or pricing_group or loyalty_eligibility or central_supplier or local_inventory_list or deactivation_document
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `store_type`, `store_id`, `store_name`, `store_owner_name`, `bl_code`, `email`, `phone`, `time_zone`, `store_format`, `opening_time`, `closing_time`, `gst_number`, `fssai_number`, `fssai_document`, `compliance_documents`, `pincode`, `state`, `district`, `city`, `address`, `pricing_group`, `loyalty_eligibility`, `allowed_devices`, `central_supplier`, `local_inventory_list`, `deactivation_document`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - StoreMasters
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportStoreMastersSchema),
  storeMasterController.exportExcel
);

/**
 * @swagger
 * /store-masters/import:
 *   get:
 *     summary: Download storeMaster import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk storeMaster import.
 *       Requires `import` permission on StoreMaster Management (`/admin/store-masters`).
 *
 *       **Columns:** `store_type`, `store_id`, `store_name`, `store_owner_name`, `bl_code`, `email`, `phone`, `time_zone`, `store_format`, `opening_time`, `closing_time`, `gst_number`, `fssai_number`, `fssai_document`, `compliance_documents`, `pincode`, `state`, `district`, `city`, `address`, `pricing_group`, `loyalty_eligibility`, `allowed_devices`, `central_supplier`, `local_inventory_list`, `deactivation_document`, `status`
 *       **Upsert key:** `bl_code`
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - StoreMasters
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
 *     summary: Import storeMasters from CSV or Excel
 *     description: |
 *       Upsert storeMasters from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on StoreMaster Management (`/admin/store-masters`).
 *       Maker-checker follows the existing storeMaster create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** `bl_code`
 *       **Columns:** `store_type`, `store_id`, `store_name`, `store_owner_name`, `bl_code`, `email`, `phone`, `time_zone`, `store_format`, `opening_time`, `closing_time`, `gst_number`, `fssai_number`, `fssai_document`, `compliance_documents`, `pincode`, `state`, `district`, `city`, `address`, `pricing_group`, `loyalty_eligibility`, `allowed_devices`, `central_supplier`, `local_inventory_list`, `deactivation_document`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - StoreMasters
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importStoreMasterTemplateSchema),
  storeMasterController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.IMPORT),
  upload.importFile('file'),
  storeMasterController.importFile
);


/**
 * @swagger
 * /store-masters:
 *   get:
 *     summary: Get all storeMasters
 *     description: |
 *       Retrieve storeMasters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by store_type or store_name or store_owner_name or bl_code or email or phone or time_zone or store_format or opening_time or closing_time or gst_number or fssai_number or fssai_document or pincode or state or district or city or address or pricing_group or loyalty_eligibility or central_supplier or local_inventory_list or deactivation_document
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `store_type`, `store_id`, `store_name`, `store_owner_name`, `bl_code`, `email`, `phone`, `time_zone`, `store_format`, `opening_time`, `closing_time`, `gst_number`, `fssai_number`, `fssai_document`, `compliance_documents`, `pincode`, `state`, `district`, `city`, `address`, `pricing_group`, `loyalty_eligibility`, `allowed_devices`, `central_supplier`, `local_inventory_list`, `deactivation_document`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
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
 *         description: StoreMasters retrieved successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_MASTERS),
  decryptCustomQueryParams,
  validateRequest(listStoreMastersSchema),
  storeMasterController.findAll
);


/**
 * @swagger
 * /store-masters/{id}:
 *   get:
 *     summary: Get storeMaster by ID
 *     description: |
 *       Retrieve a storeMaster by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreMaster ID
 *     responses:
 *       200:
 *         description: StoreMaster retrieved successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_MASTERS),
  validateRequest(getStoreMasterByIdSchema),
  storeMasterController.findById
);

/**
 * @swagger
 * /store-masters:
 *   post:
 *     summary: Create a new storeMaster
 *     description: |
 *       Create a new storeMaster.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `store_type` (string, required): StoreMaster store type
 *         - `store_id` (string, required): StoreMaster store id
 *         - `store_name` (string, required): StoreMaster store name
 *         - `store_owner_name` (string, required): StoreMaster store owner name
 *         - `bl_code` (string, required): StoreMaster bl code
 *         - `email` (string, required): StoreMaster email
 *         - `phone` (string, required): StoreMaster phone
 *         - `time_zone` (string, required): StoreMaster time zone
 *         - `store_format` (string, required): StoreMaster store format
 *         - `opening_time` (string, required): StoreMaster opening time
 *         - `closing_time` (string, required): StoreMaster closing time
 *         - `gst_number` (string, required): StoreMaster gst number
 *         - `fssai_number` (string, required): StoreMaster fssai number
 *         - `fssai_document` (string, required): StoreMaster fssai document
 *         - `compliance_documents` (object|null, optional): StoreMaster compliance documents
 *         - `pincode` (string, required): StoreMaster pincode
 *         - `state` (string, required): StoreMaster state
 *         - `district` (string, required): StoreMaster district
 *         - `city` (string, required): StoreMaster city
 *         - `address` (string, required): StoreMaster address
 *         - `pricing_group` (string, required): StoreMaster pricing group
 *         - `loyalty_eligibility` (string, required): StoreMaster loyalty eligibility
 *         - `allowed_devices` (object|null, optional): StoreMaster allowed devices
 *         - `central_supplier` (string, required): StoreMaster central supplier
 *         - `local_inventory_list` (string, required): StoreMaster local inventory list
 *         - `deactivation_document` (string, required): StoreMaster deactivation document
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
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
 *         description: StoreMaster created successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createStoreMasterSchema),
  storeMasterController.create
);

/**
 * @swagger
 * /store-masters/{id}:
 *   put:
 *     summary: Update a storeMaster
 *     description: |
 *       Update an existing storeMaster.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `store_type` (string, optional): StoreMaster store type
 *         - `store_id` (string, optional): StoreMaster store id
 *         - `store_name` (string, optional): StoreMaster store name
 *         - `store_owner_name` (string, optional): StoreMaster store owner name
 *         - `bl_code` (string, optional): StoreMaster bl code
 *         - `email` (string, optional): StoreMaster email
 *         - `phone` (string, optional): StoreMaster phone
 *         - `time_zone` (string, optional): StoreMaster time zone
 *         - `store_format` (string, optional): StoreMaster store format
 *         - `opening_time` (string, optional): StoreMaster opening time
 *         - `closing_time` (string, optional): StoreMaster closing time
 *         - `gst_number` (string, optional): StoreMaster gst number
 *         - `fssai_number` (string, optional): StoreMaster fssai number
 *         - `fssai_document` (string, optional): StoreMaster fssai document
 *         - `compliance_documents` (object|null, optional): StoreMaster compliance documents
 *         - `pincode` (string, optional): StoreMaster pincode
 *         - `state` (string, optional): StoreMaster state
 *         - `district` (string, optional): StoreMaster district
 *         - `city` (string, optional): StoreMaster city
 *         - `address` (string, optional): StoreMaster address
 *         - `pricing_group` (string, optional): StoreMaster pricing group
 *         - `loyalty_eligibility` (string, optional): StoreMaster loyalty eligibility
 *         - `allowed_devices` (object|null, optional): StoreMaster allowed devices
 *         - `central_supplier` (string, optional): StoreMaster central supplier
 *         - `local_inventory_list` (string, optional): StoreMaster local inventory list
 *         - `deactivation_document` (string, optional): StoreMaster deactivation document
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreMaster ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreMaster updated successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateStoreMasterSchema),
  storeMasterController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.STORE_MASTERS,
  updateStoreMasterStatusSchema,
  storeMasterController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /store-masters/{id}:
 *   delete:
 *     summary: Delete a storeMaster (soft delete)
 *     description: |
 *       Soft delete a storeMaster by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreMasters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreMaster ID
 *     responses:
 *       200:
 *         description: StoreMaster deleted successfully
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
  requirePermission(MenuRoute.STORE_MASTERS, PermissionAction.DELETE),
  validateRequest(deleteStoreMasterSchema),
  storeMasterController.delete
);

export default router;
