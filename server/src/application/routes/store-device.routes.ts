
import {
  createStoreDeviceSchema,
  updateStoreDeviceSchema,
  getStoreDeviceByIdSchema,
  deleteStoreDeviceSchema,
  listStoreDevicesSchema,
  exportStoreDevicesSchema,
  importStoreDeviceTemplateSchema,

} from '@application/validations/store-device.schema';
import { updateStoreDeviceStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import storeDeviceController from '@controllers/store-device.controller';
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
 * /store-devices/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a storeDevice approval request
 *     description: |
 *       Approve a pending storeDevice create/update/delete request and apply the changes.
 *       Requires `approval` permission on StoreDevice Management (`/admin/store-devices`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreDevice approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreDevice approval request approved successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  storeDeviceController.approveApproval
);

/**
 * @swagger
 * /store-devices/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a storeDevice approval request
 *     description: |
 *       Reject a pending storeDevice create/update/delete request.
 *       Requires `approval` permission on StoreDevice Management (`/admin/store-devices`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreDevice approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreDevice approval request rejected successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  storeDeviceController.rejectApproval
);

/**
 * @swagger
 * /store-devices/active/list:
 *   get:
 *     summary: Get all active storeDevices
 *     description: |
 *       Retrieve active storeDevices with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by device_type or device_id or serial_number or model_name or device_status or store_name or install_date or warranty_until or ownership
 *         - `sort_by` (string, optional): `id`, `device_type`, `device_id`, `serial_number`, `model_name`, `device_status`, `store_name`, `install_date`, `warranty_until`, `ownership`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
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
 *         description: Active storeDevices retrieved successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_DEVICES),
  decryptCustomQueryParams,
  validateRequest(listStoreDevicesSchema),
  storeDeviceController.findAllActive
);

/**
 * @swagger
 * /store-devices/export/excel:
 *   get:
 *     summary: Export storeDevices to Excel
 *     description: |
 *       Export filtered storeDevice data as an Excel (.xlsx) file.
 *       Supports the same filters as the storeDevice list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by device_type or device_id or serial_number or model_name or device_status or store_name or install_date or warranty_until or ownership
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `device_type`, `device_id`, `serial_number`, `model_name`, `device_status`, `store_name`, `install_date`, `warranty_until`, `ownership`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - StoreDevices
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportStoreDevicesSchema),
  storeDeviceController.exportExcel
);

/**
 * @swagger
 * /store-devices/import:
 *   get:
 *     summary: Download storeDevice import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk storeDevice import.
 *       Requires `import` permission on StoreDevice Management (`/admin/store-devices`).
 *
 *       **Columns:** `device_type`, `device_id`, `serial_number`, `model_name`, `device_status`, `store_name`, `install_date`, `warranty_until`, `ownership`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - StoreDevices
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
 *     summary: Import storeDevices from CSV or Excel
 *     description: |
 *       Upsert storeDevices from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on StoreDevice Management (`/admin/store-devices`).
 *       Maker-checker follows the existing storeDevice create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `device_type`, `device_id`, `serial_number`, `model_name`, `device_status`, `store_name`, `install_date`, `warranty_until`, `ownership`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - StoreDevices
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importStoreDeviceTemplateSchema),
  storeDeviceController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.IMPORT),
  upload.importFile('file'),
  storeDeviceController.importFile
);


/**
 * @swagger
 * /store-devices:
 *   get:
 *     summary: Get all storeDevices
 *     description: |
 *       Retrieve storeDevices with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by device_type or device_id or serial_number or model_name or device_status or store_name or install_date or warranty_until or ownership
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `device_type`, `device_id`, `serial_number`, `model_name`, `device_status`, `store_name`, `install_date`, `warranty_until`, `ownership`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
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
 *         description: StoreDevices retrieved successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_DEVICES),
  decryptCustomQueryParams,
  validateRequest(listStoreDevicesSchema),
  storeDeviceController.findAll
);


/**
 * @swagger
 * /store-devices/{id}:
 *   get:
 *     summary: Get storeDevice by ID
 *     description: |
 *       Retrieve a storeDevice by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreDevice ID
 *     responses:
 *       200:
 *         description: StoreDevice retrieved successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_DEVICES),
  validateRequest(getStoreDeviceByIdSchema),
  storeDeviceController.findById
);

/**
 * @swagger
 * /store-devices:
 *   post:
 *     summary: Create a new storeDevice
 *     description: |
 *       Create a new storeDevice.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `device_type` (string, required): StoreDevice device type
 *         - `device_id` (string, required): StoreDevice device id
 *         - `serial_number` (string, required): StoreDevice serial number
 *         - `model_name` (string, required): StoreDevice model name
 *         - `device_status` (string, required): StoreDevice device status
 *         - `store_name` (string, required): StoreDevice store name
 *         - `install_date` (string, required): StoreDevice install date
 *         - `warranty_until` (string, required): StoreDevice warranty until
 *         - `ownership` (string, required): StoreDevice ownership
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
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
 *         description: StoreDevice created successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createStoreDeviceSchema),
  storeDeviceController.create
);

/**
 * @swagger
 * /store-devices/{id}:
 *   put:
 *     summary: Update a storeDevice
 *     description: |
 *       Update an existing storeDevice.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `device_type` (string, optional): StoreDevice device type
 *         - `device_id` (string, optional): StoreDevice device id
 *         - `serial_number` (string, optional): StoreDevice serial number
 *         - `model_name` (string, optional): StoreDevice model name
 *         - `device_status` (string, optional): StoreDevice device status
 *         - `store_name` (string, optional): StoreDevice store name
 *         - `install_date` (string, optional): StoreDevice install date
 *         - `warranty_until` (string, optional): StoreDevice warranty until
 *         - `ownership` (string, optional): StoreDevice ownership
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreDevice ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreDevice updated successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateStoreDeviceSchema),
  storeDeviceController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.STORE_DEVICES,
  updateStoreDeviceStatusSchema,
  storeDeviceController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /store-devices/{id}:
 *   delete:
 *     summary: Delete a storeDevice (soft delete)
 *     description: |
 *       Soft delete a storeDevice by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreDevices
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreDevice ID
 *     responses:
 *       200:
 *         description: StoreDevice deleted successfully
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
  requirePermission(MenuRoute.STORE_DEVICES, PermissionAction.DELETE),
  validateRequest(deleteStoreDeviceSchema),
  storeDeviceController.delete
);

export default router;
