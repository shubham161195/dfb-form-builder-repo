
import {
  createVendorMasterSchema,
  updateVendorMasterSchema,
  getVendorMasterByIdSchema,
  deleteVendorMasterSchema,
  listVendorMastersSchema,
  exportVendorMastersSchema,
  importVendorMasterTemplateSchema,
  assignVendorMasterSchema,
  updateVendorAssignmentSchema,
  listVendorAssignmentsSchema,
  listVendorAssignmentActiveSchema,

} from '@application/validations/vendor-master.schema';
import { updateVendorMasterStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import vendorMasterController from '@controllers/vendor-master.controller';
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
 * components:
 *   schemas:
 *     VendorSkuAssignmentItem:
 *       type: object
 *       required: [vendor_id, sku_id]
 *       properties:
 *         id:
 *           type: integer
 *           description: Junction row id (list responses only)
 *           example: 10
 *         vendor_id:
 *           type: integer
 *           minimum: 1
 *           description: Vendor master ID
 *           example: 1
 *         sku_id:
 *           type: integer
 *           minimum: 1
 *           description: SKU master ID
 *           example: 1
 *         created_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *         updated_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *     VendorMaterialAssignmentItem:
 *       type: object
 *       required: [vendor_id, material_id]
 *       properties:
 *         id:
 *           type: integer
 *           description: Junction row id (list responses only)
 *           example: 20
 *         vendor_id:
 *           type: integer
 *           minimum: 1
 *           description: Vendor master ID
 *           example: 1
 *         material_id:
 *           type: integer
 *           minimum: 1
 *           description: Material ID
 *           example: 1
 *         created_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *         updated_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *     VendorAssignmentRequest:
 *       type: object
 *       description: |
 *         Plain JSON to encrypt before calling `POST /vendor-masters/assign`.
 *         At least one of `sku` or `material` must be a non-empty array.
 *       properties:
 *         sku:
 *           type: array
 *           description: Optional array of vendor↔SKU link objects
 *           items:
 *             $ref: '#/components/schemas/VendorSkuAssignmentItem'
 *           example:
 *             - vendor_id: 1
 *               sku_id: 1
 *             - vendor_id: 1
 *               sku_id: 2
 *         material:
 *           type: array
 *           description: Optional array of vendor↔material link objects
 *           items:
 *             $ref: '#/components/schemas/VendorMaterialAssignmentItem'
 *           example:
 *             - vendor_id: 1
 *               material_id: 1
 *     VendorAssignmentAppliedResponse:
 *       type: object
 *       description: Returned when assignment is auto-approved / applied immediately
 *       properties:
 *         sku:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/VendorSkuAssignmentItem'
 *         material:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/VendorMaterialAssignmentItem'
 *         links_created:
 *           type: integer
 *           description: Total number of links created
 *           example: 2
 *     VendorAssignmentListResponse:
 *       type: object
 *       properties:
 *         sku:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/VendorSkuAssignmentItem'
 *         material:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/VendorMaterialAssignmentItem'
 *         pagination:
 *           type: object
 *           properties:
 *             page:
 *               type: integer
 *             per_page:
 *               type: integer
 *             total_records:
 *               type: integer
 *             total_pages:
 *               type: integer
 */

/**
 * @swagger
 * /vendor-masters/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a vendor_master approval request
 *     description: |
 *       Approve a pending vendor_master create/update/delete **or vendor assignment** request and apply the changes.
 *       Requires `approval` permission on Vendor_master Management (`/admin/vendor-masters`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: VendorMaster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: VendorMaster approval request approved successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  vendorMasterController.approveApproval
);

/**
 * @swagger
 * /vendor-masters/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a vendor_master approval request
 *     description: |
 *       Reject a pending vendor_master create/update/delete **or vendor assignment** request.
 *       Requires `approval` permission on Vendor_master Management (`/admin/vendor-masters`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid name" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: VendorMaster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: VendorMaster approval request rejected successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  vendorMasterController.rejectApproval
);

/**
 * @swagger
 * /vendor-masters/active/list:
 *   get:
 *     summary: Get active vendor_masters
 *     description: |
 *       Retrieve active vendor_masters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or description or email or addess or Note
 *         - `sort_by` (string, optional): `id`, `name`, `description`, `phone1`, `phone2`, `email`, `addess`, `Note`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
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
 *         description: Active vendor_masters retrieved successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.VENDOR_MASTERS),
  decryptCustomQueryParams,
  validateRequest(listVendorMastersSchema),
  vendorMasterController.findAllActive
);

/**
 * @swagger
 * /vendor-masters/export/excel:
 *   get:
 *     summary: Export vendor_masters to Excel
 *     description: |
 *       Export filtered vendor_master data as an Excel (.xlsx) file.
 *       Supports the same filters as the vendor_master list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by name or description or email or addess or Note
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `name`, `description`, `phone1`, `phone2`, `email`, `addess`, `Note`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - Vendor_masters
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportVendorMastersSchema),
  vendorMasterController.exportExcel
);

/**
 * @swagger
 * /vendor-masters/import:
 *   get:
 *     summary: Download vendor_master import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk vendor_master import.
 *       Requires `import` permission on Vendor_master Management (`/admin/vendor-masters`).
 *
 *       **Columns:** `name`, `description`, `phone1`, `phone2`, `email`, `addess`, `Note`, `status`
 *       **Upsert key:** `name`
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - Vendor_masters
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
 *     summary: Import vendor_masters from CSV or Excel
 *     description: |
 *       Upsert vendor_masters from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on Vendor_master Management (`/admin/vendor-masters`).
 *       Maker-checker follows the existing vendor_master create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** `name`
 *       **Columns:** `name`, `description`, `phone1`, `phone2`, `email`, `addess`, `Note`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - Vendor_masters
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importVendorMasterTemplateSchema),
  vendorMasterController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.IMPORT),
  upload.importFile('file'),
  vendorMasterController.importFile
);


/**
 * @swagger
 * /vendor-masters:
 *   get:
 *     summary: Get all vendor_masters
 *     description: |
 *       Retrieve vendor_masters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or description or email or addess or Note
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `name`, `description`, `phone1`, `phone2`, `email`, `addess`, `Note`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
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
 *         description: Vendor_masters retrieved successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.VENDOR_MASTERS),
  decryptCustomQueryParams,
  validateRequest(listVendorMastersSchema),
  vendorMasterController.findAll
);


/**
 * @swagger
 * /vendor-masters/assign:
 *   post:
 *     summary: Assign SKUs and materials to vendors
 *     description: |
 *       Bulk-create vendor↔SKU and vendor↔material links (all-or-nothing).
 *       Conflicts with **409** if any pair already exists or is duplicated in the request.
 *       Uses maker-checker when approval is required (`VENDOR_ASSIGNMENT`).
 *       Requires `add` permission on Vendor_master Management (`/admin/vendor-masters`).
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload (`VendorAssignmentRequest`) using `/custom-crypto/encrypt`.
 *       - Plain fields:
 *         - `sku` (array of objects, optional): each `{ "vendor_id": 1, "sku_id": 1 }`
 *         - `material` (array of objects, optional): each `{ "vendor_id": 1, "material_id": 1 }`
 *       - At least one of `sku` or `material` must be a non-empty array.
 *
 *       **Example plain payload:**
 *       ```json
 *       {
 *         "sku": [
 *           { "vendor_id": 1, "sku_id": 1 },
 *           { "vendor_id": 1, "sku_id": 2 }
 *         ],
 *         "material": [
 *           { "vendor_id": 1, "material_id": 1 }
 *         ]
 *       }
 *       ```
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *       - Auto-approved: `VendorAssignmentAppliedResponse` (`sku`, `material`, `links_created`)
 *       - Pending approval: approval submit summary (`approvalRequestId`, `requestNo`, `status`, `entityType`)
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *           examples:
 *             encrypted:
 *               summary: Encrypted request (what the API accepts)
 *               value:
 *                 request_data: <encrypted token from /custom-crypto/encrypt>
 *             plainPayloadReference:
 *               summary: Plain payload to encrypt (not sent directly)
 *               value:
 *                 sku:
 *                   - vendor_id: 1
 *                     sku_id: 1
 *                   - vendor_id: 1
 *                     sku_id: 2
 *                 material:
 *                   - vendor_id: 1
 *                     material_id: 1
 *     responses:
 *       201:
 *         description: Vendor assignment created successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: Vendor assignment submitted for approval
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
 *       409:
 *         $ref: '#/components/responses/ConflictError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 *   get:
 *     summary: List vendor SKU and material assignments
 *     description: |
 *       Retrieve vendor↔SKU and vendor↔material links with pagination.
 *       Returns grouped `sku` and `material` arrays (same shape as assign/update payload, plus link `id` and timestamps).
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` / `per_page` (integer, optional): Items per page per section (default 10)
 *         - `vendor_id` (integer, optional): Filter by vendor
 *         - `sku_id` (integer, optional): Filter SKU links by SKU id
 *         - `material_id` (integer, optional): Filter material links by material id
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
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
 *         description: Vendor assignments retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 *   put:
 *     summary: Update vendor SKU and material assignments
 *     description: |
 *       Sync/replace vendor↔SKU and vendor↔material links for vendors included in the payload.
 *       For each vendor in `sku`, existing SKU links for that vendor are replaced with the provided list.
 *       For each vendor in `material`, existing material links for that vendor are replaced similarly.
 *       Uses maker-checker when approval is required (`VENDOR_ASSIGNMENT` + `UPDATE`).
 *       Requires `edit` permission on Vendor_master Management (`/admin/vendor-masters`).
 *
 *       **Request body (encrypted):**
 *       - Same plain payload shape as `POST /vendor-masters/assign` (`VendorAssignmentRequest`).
 *
 *       **Response (encrypted):**
 *       - Auto-approved: `VendorAssignmentAppliedResponse`
 *       - Pending approval: approval submit summary
 *     tags:
 *       - Vendor_masters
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
 *       200:
 *         description: Vendor assignment updated successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: Vendor assignment update submitted for approval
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
  '/assign',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(assignVendorMasterSchema),
  vendorMasterController.assign
);

router.get(
  '/assign',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(listVendorAssignmentsSchema),
  vendorMasterController.listAssignments
);

/**
 * @swagger
 * /vendor-masters/assign/sku/active-list:
 *   get:
 *     summary: Get active SKUs assigned to a vendor
 *     description: |
 *       Returns only **active** SKUs linked to the given vendor via `vendor_sku`.
 *       Suitable for dropdowns.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `vendor_id` (integer, required): Vendor master id
 *
 *       **Response (encrypted):**
 *       - Plain shape: `{ "vendor_id", "sku": [{ "id", "name" }] }`
 *     tags:
 *       - Vendor_masters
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
 *         description: Active vendor SKU assignments retrieved successfully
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
router.get(
  '/assign/sku/active-list',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(listVendorAssignmentActiveSchema),
  vendorMasterController.listActiveSkuAssignments
);

/**
 * @swagger
 * /vendor-masters/assign/material/active-list:
 *   get:
 *     summary: Get active materials assigned to a vendor
 *     description: |
 *       Returns only **active** materials linked to the given vendor via `vendor_material`.
 *       Suitable for dropdowns.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `vendor_id` (integer, required): Vendor master id
 *
 *       **Response (encrypted):**
 *       - Plain shape: `{ "vendor_id", "material": [{ "id", "name" }] }`
 *     tags:
 *       - Vendor_masters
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
 *         description: Active vendor material assignments retrieved successfully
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
router.get(
  '/assign/material/active-list',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(listVendorAssignmentActiveSchema),
  vendorMasterController.listActiveMaterialAssignments
);

router.put(
  '/assign',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateVendorAssignmentSchema),
  vendorMasterController.updateAssignments
);

/**
 * @swagger
 * /vendor-masters/assign/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a vendor assignment approval request
 *     description: |
 *       Approve a pending vendor assignment create/update request (`VENDOR_ASSIGNMENT` only).
 *       Requires `approval` permission on Vendor_master Management (`/admin/vendor-masters`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Vendor assignment approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Vendor assignment approval request approved successfully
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
  '/assign/approvals/:requestId/approve',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  vendorMasterController.approveAssignmentApproval
);

/**
 * @swagger
 * /vendor-masters/assign/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a vendor assignment approval request
 *     description: |
 *       Reject a pending vendor assignment create/update request (`VENDOR_ASSIGNMENT` only).
 *       Requires `approval` permission on Vendor_master Management (`/admin/vendor-masters`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid assignment" }` using `/custom-crypto/encrypt`.
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Vendor assignment approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Vendor assignment approval request rejected successfully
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
  '/assign/approvals/:requestId/reject',
  authenticate,
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  vendorMasterController.rejectAssignmentApproval
);


/**
 * @swagger
 * /vendor-masters/{id}:
 *   get:
 *     summary: Get vendor_master by ID
 *     description: |
 *       Retrieve a vendor_master by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: VendorMaster ID
 *     responses:
 *       200:
 *         description: VendorMaster retrieved successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.VENDOR_MASTERS),
  validateRequest(getVendorMasterByIdSchema),
  vendorMasterController.findById
);

/**
 * @swagger
 * /vendor-masters:
 *   post:
 *     summary: Create a new vendor_master
 *     description: |
 *       Create a new vendor_master.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, required): VendorMaster name
 *         - `description` (string, optional): VendorMaster description
 *         - `phone1` (string, required): VendorMaster phone1
 *         - `phone2` (string, required): VendorMaster phone2
 *         - `email` (string, required): VendorMaster email
 *         - `addess` (string, required): VendorMaster addess
 *         - `Note` (string, required): VendorMaster Note
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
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
 *         description: VendorMaster created successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createVendorMasterSchema),
  vendorMasterController.create
);

/**
 * @swagger
 * /vendor-masters/{id}:
 *   put:
 *     summary: Update a vendor_master
 *     description: |
 *       Update an existing vendor_master.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, optional): VendorMaster name
 *         - `description` (string, optional): VendorMaster description
 *         - `phone1` (string, optional): VendorMaster phone1
 *         - `phone2` (string, optional): VendorMaster phone2
 *         - `email` (string, optional): VendorMaster email
 *         - `addess` (string, optional): VendorMaster addess
 *         - `Note` (string, optional): VendorMaster Note
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: VendorMaster ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: VendorMaster updated successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateVendorMasterSchema),
  vendorMasterController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.VENDOR_MASTERS,
  updateVendorMasterStatusSchema,
  vendorMasterController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /vendor-masters/{id}:
 *   delete:
 *     summary: Delete a vendor_master (soft delete)
 *     description: |
 *       Soft delete a vendor_master by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Vendor_masters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: VendorMaster ID
 *     responses:
 *       200:
 *         description: VendorMaster deleted successfully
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
  requirePermission(MenuRoute.VENDOR_MASTERS, PermissionAction.DELETE),
  validateRequest(deleteVendorMasterSchema),
  vendorMasterController.delete
);

export default router;
