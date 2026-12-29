'use strict';

import {
  createBranchSchema,
  updateBranchSchema,
  getBranchByIdSchema,
  deleteBranchSchema,
  listBranchesSchema,
  exportBranchesSchema,
  getBranchTreeSchema,
  getBranchChildrenSchema,
  getBranchDescendantsSchema,
  assignBranchVendorSchema,
  updateBranchVendorAssignmentSchema,
  deleteBranchVendorAssignmentSchema,
  listBranchVendorAssignmentsSchema,
} from '@application/validations/branch-master.schema';
import { updateBranchStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import branchMasterController from '@controllers/branch-master.controller';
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
import { importStateTemplateSchema as importTemplateSchema } from '@application/validations/state-master.schema';
import { Router } from 'express';

const router = Router();

router.use(encryptCustomResponseBody);

/**
 * @swagger
 * components:
 *   schemas:
 *     BranchVendorSkuAssignmentItem:
 *       type: object
 *       required: [branch_id, vendor_sku_id]
 *       properties:
 *         id:
 *           type: integer
 *           description: Junction row id (list responses only)
 *           example: 10
 *         branch_id:
 *           type: integer
 *           minimum: 1
 *           description: Branch ID
 *           example: 1
 *         vendor_sku_id:
 *           type: integer
 *           minimum: 1
 *           description: Vendor SKU junction ID
 *           example: 1
 *         created_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *         updated_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *     BranchVendorMaterialAssignmentItem:
 *       type: object
 *       required: [branch_id, vendor_material_id]
 *       properties:
 *         id:
 *           type: integer
 *           description: Junction row id (list responses only)
 *           example: 20
 *         branch_id:
 *           type: integer
 *           minimum: 1
 *           description: Branch ID
 *           example: 1
 *         vendor_material_id:
 *           type: integer
 *           minimum: 1
 *           description: Vendor material junction ID
 *           example: 1
 *         created_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *         updated_at:
 *           type: integer
 *           description: Unix timestamp in seconds (list responses only)
 *           example: 1785153036
 *     BranchVendorAssignmentRequest:
 *       type: object
 *       description: |
 *         Plain JSON to encrypt before calling `POST|PUT|DELETE /branches/assign-vendor`.
 *         At least one of `vendor_sku` or `vendor_material` must be a non-empty array.
 *       properties:
 *         vendor_sku:
 *           type: array
 *           description: Optional array of branch↔vendor_sku link objects
 *           items:
 *             $ref: '#/components/schemas/BranchVendorSkuAssignmentItem'
 *           example:
 *             - branch_id: 1
 *               vendor_sku_id: 1
 *             - branch_id: 1
 *               vendor_sku_id: 2
 *         vendor_material:
 *           type: array
 *           description: Optional array of branch↔vendor_material link objects
 *           items:
 *             $ref: '#/components/schemas/BranchVendorMaterialAssignmentItem'
 *           example:
 *             - branch_id: 1
 *               vendor_material_id: 1
 *     BranchVendorAssignmentAppliedResponse:
 *       type: object
 *       description: Returned when assignment is auto-approved / applied immediately
 *       properties:
 *         vendor_sku:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/BranchVendorSkuAssignmentItem'
 *         vendor_material:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/BranchVendorMaterialAssignmentItem'
 *         links_created:
 *           type: integer
 *           description: Total number of links created (create/update)
 *           example: 2
 *         links_deleted:
 *           type: integer
 *           description: Total number of links deleted (delete)
 *           example: 1
 *     BranchVendorAssignmentListResponse:
 *       type: object
 *       properties:
 *         vendor_sku:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/BranchVendorSkuAssignmentItem'
 *         vendor_material:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/BranchVendorMaterialAssignmentItem'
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
 * /branches/import:
 *   get:
 *     summary: Download branch import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk branch import.
 *       Requires `import` permission on Branch Management (`/admin/branches`).
 *
 *       **Columns:** `branch_name`, `branch_code`, `address`, `contact_no`, `state_code`,
 *       `district_name`, `city_name`, `parent_branch_code`, `status`
 *       **Upsert key:** `branch_code`
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - Branches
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
 *     summary: Import branches from CSV or Excel
 *     description: |
 *       Upsert branches from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on Branch Management (`/admin/branches`).
 *       Maker-checker follows the existing branch create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** `branch_code`
 *       **Columns:** `branch_name`, `branch_code`, `address`, `contact_no`, `state_code`,
 *       `district_name`, `city_name`, `parent_branch_code`, `status`
 *       Optional geo/parent refs must resolve when provided.
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - Branches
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
  requirePermission(MenuRoute.BRANCHES, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importTemplateSchema),
  branchMasterController.downloadImportTemplate
);
router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.IMPORT),
  upload.importFile('file'),
  branchMasterController.importFile
);

/**
 * @swagger
 * /branches/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a branch approval request
 *     description: |
 *       Approve a pending branch create/update/delete **or branch vendor assignment** request and apply the changes.
 *       Requires `approval` permission on Branch Management (`/admin/branches`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Branch approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Branch approval request approved successfully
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
  requirePermission(MenuRoute.BRANCHES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  branchMasterController.approveApproval
);

/**
 * @swagger
 * /branches/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a branch approval request
 *     description: |
 *       Reject a pending branch create/update/delete **or branch vendor assignment** request.
 *       Requires `approval` permission on Branch Management (`/admin/branches`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid branch code" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Branch approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Branch approval request rejected successfully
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
  requirePermission(MenuRoute.BRANCHES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  branchMasterController.rejectApproval
);

/**
 * @swagger
 * /branches/active/list:
 *   get:
 *     summary: Get active branches
 *     description: |
 *       Retrieve active branches with pagination and filtering.
 *
 *       **Branch access:** Results are scoped to branches accessible to the caller.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by branch name or branch code
 *         - `parent_id` (integer, optional): Filter by parent branch ID
 *         - `state_id` (integer, optional): Filter by state ID
 *         - `district_id` (integer, optional): Filter by district ID
 *         - `city_id` (integer, optional): Filter by city ID
 *         - `sortBy` (string, optional): `id`, `branch_name`, `branch_code`, `created_at`, `updated_at`
 *         - `sortOrder` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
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
 *         description: Active branches retrieved successfully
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
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.BRANCHES),
  decryptCustomQueryParams,
  validateRequest(listBranchesSchema),
  branchMasterController.findAllActive
);

/**
 * @swagger
 * /branches/export/excel:
 *   get:
 *     summary: Export branches to Excel
 *     description: |
 *       Export filtered branch data as an Excel (.xlsx) file.
 *       Supports the same filters as the branch list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by branch name, code, or address
 *         - `status` (string, optional): `active` or `inactive`
 *         - `parent_id` (integer, optional): Filter by parent branch ID
 *         - `state_id` (integer, optional): Filter by state ID
 *         - `district_id` (integer, optional): Filter by district ID
 *         - `city_id` (integer, optional): Filter by city ID
 *         - `sort_by` (string, optional): `id`, `branch_name`, `branch_code`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - Branches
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
  requirePermission(MenuRoute.BRANCHES, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportBranchesSchema),
  branchMasterController.exportExcel
);

/**
 * @swagger
 * /branches/tree:
 *   get:
 *     summary: Get branch tree
 *     description: |
 *       Retrieve hierarchical branch structure with nested children.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `active_only` (boolean, optional): Filter only active branches (default true)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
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
 *         description: Branch tree retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/tree',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.BRANCHES),
  decryptCustomQueryParams,
  validateRequest(getBranchTreeSchema),
  branchMasterController.findBranchTree
);

/**
 * @swagger
 * /branches/roots/list:
 *   get:
 *     summary: Get root branches
 *     description: |
 *       Retrieve top-level branches with no parent (parent_id is null).
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Root branches retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/roots/list',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.BRANCHES),
  branchMasterController.findRootBranches
);

/**
 * @swagger
 * /branches:
 *   get:
 *     summary: Get all branches
 *     description: |
 *       Retrieve branches with pagination, filtering, and sorting.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by branch name or branch code
 *         - `status` (string, optional): `active` or `inactive`
 *         - `parent_id` (integer, optional): Filter by parent branch ID
 *         - `state_id` (integer, optional): Filter by state ID
 *         - `district_id` (integer, optional): Filter by district ID
 *         - `city_id` (integer, optional): Filter by city ID
 *         - `sortBy` (string, optional): `id`, `branch_name`, `branch_code`, `created_at`, `updated_at`
 *         - `sortOrder` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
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
 *         description: Branches retrieved successfully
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
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.BRANCHES),
  decryptCustomQueryParams,
  validateRequest(listBranchesSchema),
  branchMasterController.findAll
);

/**
 * @swagger
 * /branches/assign-vendor:
 *   post:
 *     summary: Assign vendor SKUs and materials to branches
 *     description: |
 *       Bulk-create branch↔vendor_sku and branch↔vendor_material links (all-or-nothing).
 *       Conflicts with **409** if any pair already exists or is duplicated in the request.
 *       Uses maker-checker when approval is required (`BRANCH_VENDOR_ASSIGNMENT`).
 *       Requires `add` permission on Branch Management (`/admin/branches`).
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload (`BranchVendorAssignmentRequest`) using `/custom-crypto/encrypt`.
 *       - Plain fields:
 *         - `vendor_sku` (array of objects, optional): each `{ "branch_id": 1, "vendor_sku_id": 1 }`
 *         - `vendor_material` (array of objects, optional): each `{ "branch_id": 1, "vendor_material_id": 1 }`
 *       - At least one of `vendor_sku` or `vendor_material` must be a non-empty array.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *       - Auto-approved: `BranchVendorAssignmentAppliedResponse`
 *       - Pending approval: approval submit summary (`approvalRequestId`, `requestNo`, `status`, `entityType`)
 *     tags:
 *       - Branches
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
 *                 vendor_sku:
 *                   - branch_id: 1
 *                     vendor_sku_id: 1
 *                   - branch_id: 1
 *                     vendor_sku_id: 2
 *                 vendor_material:
 *                   - branch_id: 1
 *                     vendor_material_id: 1
 *     responses:
 *       201:
 *         description: Branch vendor assignment created successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: Branch vendor assignment submitted for approval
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
 *     summary: List branch vendor SKU and material assignments
 *     description: |
 *       Retrieve branch↔vendor_sku and branch↔vendor_material links with pagination.
 *       Returns grouped `vendor_sku` and `vendor_material` arrays (plus link `id` and timestamps).
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` / `per_page` (integer, optional): Items per page per section (default 10)
 *         - `branch_id` (integer, optional): Filter by branch
 *         - `vendor_sku_id` (integer, optional): Filter SKU links by vendor_sku id
 *         - `vendor_material_id` (integer, optional): Filter material links by vendor_material id
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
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
 *         description: Branch vendor assignments retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 *   put:
 *     summary: Update branch vendor SKU and material assignments
 *     description: |
 *       Sync/replace branch↔vendor_sku and branch↔vendor_material links for branches included in the payload.
 *       Uses maker-checker when approval is required (`BRANCH_VENDOR_ASSIGNMENT` + `UPDATE`).
 *       Requires `edit` permission on Branch Management (`/admin/branches`).
 *
 *       **Request body (encrypted):**
 *       - Same plain payload shape as `POST /branches/assign-vendor` (`BranchVendorAssignmentRequest`).
 *
 *       **Response (encrypted):**
 *       - Auto-approved: `BranchVendorAssignmentAppliedResponse`
 *       - Pending approval: approval submit summary
 *     tags:
 *       - Branches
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
 *         description: Branch vendor assignment updated successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: Branch vendor assignment update submitted for approval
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
 *   delete:
 *     summary: Delete branch vendor SKU and material assignments
 *     description: |
 *       Delete specific branch↔vendor_sku and branch↔vendor_material links (all-or-nothing).
 *       Uses maker-checker when approval is required (`BRANCH_VENDOR_ASSIGNMENT` + `DELETE`).
 *       Requires `delete` permission on Branch Management (`/admin/branches`).
 *
 *       **Request body (encrypted):**
 *       - Same plain payload shape as `POST /branches/assign-vendor` (`BranchVendorAssignmentRequest`).
 *
 *       **Response (encrypted):**
 *       - Auto-approved: `BranchVendorAssignmentAppliedResponse` with `links_deleted`
 *       - Pending approval: approval submit summary
 *     tags:
 *       - Branches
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
 *         description: Branch vendor assignment deleted successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: Branch vendor assignment deletion submitted for approval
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
  '/assign-vendor',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(assignBranchVendorSchema),
  branchMasterController.assignVendor
);

router.get(
  '/assign-vendor',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(listBranchVendorAssignmentsSchema),
  branchMasterController.listVendorAssignments
);

router.put(
  '/assign-vendor',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateBranchVendorAssignmentSchema),
  branchMasterController.updateVendorAssignments
);

router.delete(
  '/assign-vendor',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.DELETE),
  decryptCustomRequestBody,
  validateRequest(deleteBranchVendorAssignmentSchema),
  branchMasterController.deleteVendorAssignments
);

/**
 * @swagger
 * /branches/assign-vendor/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a branch vendor assignment approval request
 *     description: |
 *       Approve a pending branch vendor assignment create/update/delete request (`BRANCH_VENDOR_ASSIGNMENT` only).
 *       Requires `approval` permission on Branch Management (`/admin/branches`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Branch vendor assignment approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Branch vendor assignment approval request approved successfully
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
  '/assign-vendor/approvals/:requestId/approve',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  branchMasterController.approveVendorAssignmentRequest
);

/**
 * @swagger
 * /branches/assign-vendor/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a branch vendor assignment approval request
 *     description: |
 *       Reject a pending branch vendor assignment create/update/delete request (`BRANCH_VENDOR_ASSIGNMENT` only).
 *       Requires `approval` permission on Branch Management (`/admin/branches`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid assignment" }` using `/custom-crypto/encrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Branch vendor assignment approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Branch vendor assignment approval request rejected successfully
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
  '/assign-vendor/approvals/:requestId/reject',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  branchMasterController.rejectVendorAssignmentRequest
);

/**
 * @swagger
 * /branches/{id}/children:
 *   get:
 *     summary: Get children of a branch
 *     description: |
 *       Retrieve direct child branches of a parent branch.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `active_only` (boolean, optional): Filter only active child branches (default false)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Parent branch ID
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: Branch children retrieved successfully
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
  '/:id/children',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.BRANCHES),
  decryptCustomQueryParams,
  validateRequest(getBranchChildrenSchema),
  branchMasterController.findChildren
);

/**
 * @swagger
 * /branches/{id}/descendants:
 *   get:
 *     summary: Get all descendant branches
 *     description: |
 *       Retrieve all nested child branches under a parent branch at every level.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `active_only` (boolean, optional): Filter only active descendant branches (default false)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Parent branch ID
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: Branch descendants retrieved successfully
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
  '/:id/descendants',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.BRANCHES),
  decryptCustomQueryParams,
  validateRequest(getBranchDescendantsSchema),
  branchMasterController.findAllDescendants
);

/**
 * @swagger
 * /branches/{id}:
 *   get:
 *     summary: Get a branch by ID
 *     description: |
 *       Retrieve branch details including parent and direct children.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Branch ID
 *     responses:
 *       200:
 *         description: Branch retrieved successfully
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
  requirePermission(MenuRoute.BRANCHES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.BRANCHES),
  validateRequest(getBranchByIdSchema),
  branchMasterController.findById
);

/**
 * @swagger
 * /branches:
 *   post:
 *     summary: Create a new branch
 *     description: |
 *       Create a new branch record, optionally under a parent branch.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `branch_name` (string, required): Branch name
 *         - `branch_code` (string, required): Branch code
 *         - `address` (string, optional): Branch address
 *         - `contact_no` (string|null, optional): Contact number (maximum 20 characters)
 *         - `state_id` (integer, required): Active approved state ID
 *         - `district_id` (integer, required): Active approved district ID belonging to the state
 *         - `city_id` (integer, required): Active approved city ID belonging to the district
 *         - `parent_id` (integer|null, optional): Parent branch ID (null for root branch)
 *         - `status` (string, optional): `active` or `inactive`
 *         - `pin` (string, optional): 6-digit PIN
 *         - `lat` (number, optional): Branch latitude
 *         - `long` (number, optional): Branch longitude
 *         - `ro_type_id` (integer, optional): Branch RO type ID
 *         - `ro_ownership_type_id` (integer, optional): Branch RO ownership type ID
 *         - `menu_card_id` (integer, optional): Branch menu card ID
 *         - `account_name` (string, optional, max 150): Branch account name
 *         - `account_number` (string, optional, max 50): Branch account number
 *         - `ifsc` (string, optional): Branch IFSC code
 *         - `upi_id` (string, optional): Branch UPI ID
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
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
 *         description: Branch created successfully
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
 *       409:
 *         $ref: '#/components/responses/ConflictError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createBranchSchema),
  branchMasterController.create
);

/**
 * @swagger
 * /branches/{id}:
 *   put:
 *     summary: Update a branch
 *     description: |
 *       Update an existing branch record, including parent assignment.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `branch_name` (string, optional): Branch name
 *         - `branch_code` (string, optional): Branch code
 *         - `address` (string, optional): Branch address
 *         - `contact_no` (string|null, optional): Contact number (maximum 20 characters)
 *         - `state_id` (integer, optional): Active approved state ID
 *         - `district_id` (integer, optional): Active approved district ID belonging to the state
 *         - `city_id` (integer, optional): Active approved city ID belonging to the district
 *           (provide all three location IDs together when changing location)
 *         - `parent_id` (integer|null, optional): Parent branch ID (null to make a root branch)
 *         - `status` (string, optional): `active` or `inactive`
 *         - `pin` (string, optional): 6-digit PIN
 *         - `lat` (number, optional): Branch latitude
 *         - `long` (number, optional): Branch longitude
 *         - `ro_type_id` (integer, optional): Branch RO type ID
 *         - `ro_ownership_type_id` (integer, optional): Branch RO ownership type ID
 *         - `menu_card_id` (integer, optional): Branch menu card ID
 *         - `account_name` (string, optional, max 150): Branch account name
 *         - `account_number` (string, optional, max 50): Branch account number
 *         - `ifsc` (string, optional): Branch IFSC code
 *         - `upi_id` (string, optional): Branch UPI ID
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Branch ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Branch updated successfully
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
 */
router.put(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateBranchSchema),
  branchMasterController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.BRANCHES,
  updateBranchStatusSchema,
  branchMasterController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /branches/{id}:
 *   delete:
 *     summary: Delete a branch
 *     description: |
 *       Soft delete a branch by setting deleted_at. Fails if the branch has child branches.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Branches
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Branch ID
 *     responses:
 *       200:
 *         description: Branch deleted successfully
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
router.delete(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.BRANCHES, PermissionAction.DELETE),
  validateRequest(deleteBranchSchema),
  branchMasterController.delete
);

export default router;
