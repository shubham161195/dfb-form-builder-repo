
import {
  createQaComprehensiveFieldCoverage20261105Schema,
  updateQaComprehensiveFieldCoverage20261105Schema,
  getQaComprehensiveFieldCoverage20261105ByIdSchema,
  deleteQaComprehensiveFieldCoverage20261105Schema,
  listQaComprehensiveFieldCoverage20261105sSchema,
  exportQaComprehensiveFieldCoverage20261105sSchema,
  importQaComprehensiveFieldCoverage20261105TemplateSchema,

} from '@application/validations/qa-comprehensive-field-coverage20261105.schema';
import { updateQaComprehensiveFieldCoverage20261105StatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import qaComprehensiveFieldCoverage20261105Controller from '@controllers/qa-comprehensive-field-coverage20261105.controller';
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
 * /qa-comprehensive-field-coverage20261105s/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a qaComprehensiveFieldCoverage20261105 approval request
 *     description: |
 *       Approve a pending qaComprehensiveFieldCoverage20261105 create/update/delete request and apply the changes.
 *       Requires `approval` permission on QaComprehensiveFieldCoverage20261105 Management (`/admin/qa-comprehensive-field-coverage20261105s`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: QaComprehensiveFieldCoverage20261105 approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: QaComprehensiveFieldCoverage20261105 approval request approved successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  qaComprehensiveFieldCoverage20261105Controller.approveApproval
);

/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a qaComprehensiveFieldCoverage20261105 approval request
 *     description: |
 *       Reject a pending qaComprehensiveFieldCoverage20261105 create/update/delete request.
 *       Requires `approval` permission on QaComprehensiveFieldCoverage20261105 Management (`/admin/qa-comprehensive-field-coverage20261105s`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: QaComprehensiveFieldCoverage20261105 approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: QaComprehensiveFieldCoverage20261105 approval request rejected successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  qaComprehensiveFieldCoverage20261105Controller.rejectApproval
);

/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s/active/list:
 *   get:
 *     summary: Get all active qaComprehensiveFieldCoverage20261105s
 *     description: |
 *       Retrieve active qaComprehensiveFieldCoverage20261105s with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by full_name or contact_method or file_upload or theme_color or start_date or appointment or email_address or internal_token or billing_month or account_password or search_term or telephone or preferred_time or website or reporting_week
 *         - `sort_by` (string, optional): `id`, `state`, `district`, `city`, `full_name`, `contact_method`, `file_upload`, `theme_color`, `start_date`, `appointment`, `email_address`, `internal_token`, `billing_month`, `age`, `account_password`, `satisfaction`, `search_term`, `telephone`, `preferred_time`, `website`, `reporting_week`, `interests`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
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
 *         description: Active qaComprehensiveFieldCoverage20261105s retrieved successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.VIEW),
  attachPermissions(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S),
  decryptCustomQueryParams,
  validateRequest(listQaComprehensiveFieldCoverage20261105sSchema),
  qaComprehensiveFieldCoverage20261105Controller.findAllActive
);

/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s/export/excel:
 *   get:
 *     summary: Export qaComprehensiveFieldCoverage20261105s to Excel
 *     description: |
 *       Export filtered qaComprehensiveFieldCoverage20261105 data as an Excel (.xlsx) file.
 *       Supports the same filters as the qaComprehensiveFieldCoverage20261105 list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by full_name or contact_method or file_upload or theme_color or start_date or appointment or email_address or internal_token or billing_month or account_password or search_term or telephone or preferred_time or website or reporting_week
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `state`, `district`, `city`, `full_name`, `contact_method`, `file_upload`, `theme_color`, `start_date`, `appointment`, `email_address`, `internal_token`, `billing_month`, `age`, `account_password`, `satisfaction`, `search_term`, `telephone`, `preferred_time`, `website`, `reporting_week`, `interests`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportQaComprehensiveFieldCoverage20261105sSchema),
  qaComprehensiveFieldCoverage20261105Controller.exportExcel
);

/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s/import:
 *   get:
 *     summary: Download qaComprehensiveFieldCoverage20261105 import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk qaComprehensiveFieldCoverage20261105 import.
 *       Requires `import` permission on QaComprehensiveFieldCoverage20261105 Management (`/admin/qa-comprehensive-field-coverage20261105s`).
 *
 *       **Columns:** `state`, `district`, `city`, `full_name`, `contact_method`, `file_upload`, `theme_color`, `start_date`, `appointment`, `email_address`, `internal_token`, `billing_month`, `age`, `account_password`, `satisfaction`, `search_term`, `telephone`, `preferred_time`, `website`, `reporting_week`, `interests`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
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
 *     summary: Import qaComprehensiveFieldCoverage20261105s from CSV or Excel
 *     description: |
 *       Upsert qaComprehensiveFieldCoverage20261105s from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on QaComprehensiveFieldCoverage20261105 Management (`/admin/qa-comprehensive-field-coverage20261105s`).
 *       Maker-checker follows the existing qaComprehensiveFieldCoverage20261105 create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `state`, `district`, `city`, `full_name`, `contact_method`, `file_upload`, `theme_color`, `start_date`, `appointment`, `email_address`, `internal_token`, `billing_month`, `age`, `account_password`, `satisfaction`, `search_term`, `telephone`, `preferred_time`, `website`, `reporting_week`, `interests`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importQaComprehensiveFieldCoverage20261105TemplateSchema),
  qaComprehensiveFieldCoverage20261105Controller.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.IMPORT),
  upload.importFile('file'),
  qaComprehensiveFieldCoverage20261105Controller.importFile
);


/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s:
 *   get:
 *     summary: Get all qaComprehensiveFieldCoverage20261105s
 *     description: |
 *       Retrieve qaComprehensiveFieldCoverage20261105s with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by full_name or contact_method or file_upload or theme_color or start_date or appointment or email_address or internal_token or billing_month or account_password or search_term or telephone or preferred_time or website or reporting_week
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `state`, `district`, `city`, `full_name`, `contact_method`, `file_upload`, `theme_color`, `start_date`, `appointment`, `email_address`, `internal_token`, `billing_month`, `age`, `account_password`, `satisfaction`, `search_term`, `telephone`, `preferred_time`, `website`, `reporting_week`, `interests`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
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
 *         description: QaComprehensiveFieldCoverage20261105s retrieved successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.VIEW),
  attachPermissions(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S),
  decryptCustomQueryParams,
  validateRequest(listQaComprehensiveFieldCoverage20261105sSchema),
  qaComprehensiveFieldCoverage20261105Controller.findAll
);


/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s/{id}:
 *   get:
 *     summary: Get qaComprehensiveFieldCoverage20261105 by ID
 *     description: |
 *       Retrieve a qaComprehensiveFieldCoverage20261105 by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: QaComprehensiveFieldCoverage20261105 ID
 *     responses:
 *       200:
 *         description: QaComprehensiveFieldCoverage20261105 retrieved successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.VIEW),
  attachPermissions(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S),
  validateRequest(getQaComprehensiveFieldCoverage20261105ByIdSchema),
  qaComprehensiveFieldCoverage20261105Controller.findById
);

/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s:
 *   post:
 *     summary: Create a new qaComprehensiveFieldCoverage20261105
 *     description: |
 *       Create a new qaComprehensiveFieldCoverage20261105.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `state` (integer, required): QaComprehensiveFieldCoverage20261105 state
 *         - `district` (integer, required): QaComprehensiveFieldCoverage20261105 district
 *         - `city` (integer, required): QaComprehensiveFieldCoverage20261105 city
 *         - `full_name` (string, required): QaComprehensiveFieldCoverage20261105 full name
 *         - `contact_method` (string, required): QaComprehensiveFieldCoverage20261105 contact method
 *         - `file_upload` (string, required): QaComprehensiveFieldCoverage20261105 file upload
 *         - `theme_color` (string, required): QaComprehensiveFieldCoverage20261105 theme color
 *         - `start_date` (string, required): QaComprehensiveFieldCoverage20261105 start date
 *         - `appointment` (string, required): QaComprehensiveFieldCoverage20261105 appointment
 *         - `email_address` (string, required): QaComprehensiveFieldCoverage20261105 email address
 *         - `internal_token` (string, required): QaComprehensiveFieldCoverage20261105 internal token
 *         - `billing_month` (string, required): QaComprehensiveFieldCoverage20261105 billing month
 *         - `age` (integer, required): QaComprehensiveFieldCoverage20261105 age
 *         - `account_password` (string, required): QaComprehensiveFieldCoverage20261105 account password
 *         - `satisfaction` (integer, required): QaComprehensiveFieldCoverage20261105 satisfaction
 *         - `search_term` (string, required): QaComprehensiveFieldCoverage20261105 search term
 *         - `telephone` (string, required): QaComprehensiveFieldCoverage20261105 telephone
 *         - `preferred_time` (string, required): QaComprehensiveFieldCoverage20261105 preferred time
 *         - `website` (string, required): QaComprehensiveFieldCoverage20261105 website
 *         - `reporting_week` (string, required): QaComprehensiveFieldCoverage20261105 reporting week
 *         - `interests` (object|null, optional): QaComprehensiveFieldCoverage20261105 interests
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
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
 *         description: QaComprehensiveFieldCoverage20261105 created successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createQaComprehensiveFieldCoverage20261105Schema),
  qaComprehensiveFieldCoverage20261105Controller.create
);

/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s/{id}:
 *   put:
 *     summary: Update a qaComprehensiveFieldCoverage20261105
 *     description: |
 *       Update an existing qaComprehensiveFieldCoverage20261105.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `state` (integer, optional): QaComprehensiveFieldCoverage20261105 state
 *         - `district` (integer, optional): QaComprehensiveFieldCoverage20261105 district
 *         - `city` (integer, optional): QaComprehensiveFieldCoverage20261105 city
 *         - `full_name` (string, optional): QaComprehensiveFieldCoverage20261105 full name
 *         - `contact_method` (string, optional): QaComprehensiveFieldCoverage20261105 contact method
 *         - `file_upload` (string, optional): QaComprehensiveFieldCoverage20261105 file upload
 *         - `theme_color` (string, optional): QaComprehensiveFieldCoverage20261105 theme color
 *         - `start_date` (string, optional): QaComprehensiveFieldCoverage20261105 start date
 *         - `appointment` (string, optional): QaComprehensiveFieldCoverage20261105 appointment
 *         - `email_address` (string, optional): QaComprehensiveFieldCoverage20261105 email address
 *         - `internal_token` (string, optional): QaComprehensiveFieldCoverage20261105 internal token
 *         - `billing_month` (string, optional): QaComprehensiveFieldCoverage20261105 billing month
 *         - `age` (integer, optional): QaComprehensiveFieldCoverage20261105 age
 *         - `account_password` (string, optional): QaComprehensiveFieldCoverage20261105 account password
 *         - `satisfaction` (integer, optional): QaComprehensiveFieldCoverage20261105 satisfaction
 *         - `search_term` (string, optional): QaComprehensiveFieldCoverage20261105 search term
 *         - `telephone` (string, optional): QaComprehensiveFieldCoverage20261105 telephone
 *         - `preferred_time` (string, optional): QaComprehensiveFieldCoverage20261105 preferred time
 *         - `website` (string, optional): QaComprehensiveFieldCoverage20261105 website
 *         - `reporting_week` (string, optional): QaComprehensiveFieldCoverage20261105 reporting week
 *         - `interests` (object|null, optional): QaComprehensiveFieldCoverage20261105 interests
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: QaComprehensiveFieldCoverage20261105 ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: QaComprehensiveFieldCoverage20261105 updated successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateQaComprehensiveFieldCoverage20261105Schema),
  qaComprehensiveFieldCoverage20261105Controller.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S,
  updateQaComprehensiveFieldCoverage20261105StatusSchema,
  qaComprehensiveFieldCoverage20261105Controller.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /qa-comprehensive-field-coverage20261105s/{id}:
 *   delete:
 *     summary: Delete a qaComprehensiveFieldCoverage20261105 (soft delete)
 *     description: |
 *       Soft delete a qaComprehensiveFieldCoverage20261105 by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - QaComprehensiveFieldCoverage20261105s
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: QaComprehensiveFieldCoverage20261105 ID
 *     responses:
 *       200:
 *         description: QaComprehensiveFieldCoverage20261105 deleted successfully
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
  requirePermission(MenuRoute.QA_COMPREHENSIVE_FIELD_COVERAGE20261105S, PermissionAction.DELETE),
  validateRequest(deleteQaComprehensiveFieldCoverage20261105Schema),
  qaComprehensiveFieldCoverage20261105Controller.delete
);

export default router;
