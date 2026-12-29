
import {
  createShiftRosterSchema,
  updateShiftRosterSchema,
  getShiftRosterByIdSchema,
  deleteShiftRosterSchema,
  listShiftRostersSchema,
  exportShiftRostersSchema,
  importShiftRosterTemplateSchema,

} from '@application/validations/shift-roster.schema';
import { updateShiftRosterStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import shiftRosterController from '@controllers/shift-roster.controller';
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
 * /shift-rosters/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a shiftRoster approval request
 *     description: |
 *       Approve a pending shiftRoster create/update/delete request and apply the changes.
 *       Requires `approval` permission on ShiftRoster Management (`/admin/shift-rosters`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ShiftRoster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: ShiftRoster approval request approved successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  shiftRosterController.approveApproval
);

/**
 * @swagger
 * /shift-rosters/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a shiftRoster approval request
 *     description: |
 *       Reject a pending shiftRoster create/update/delete request.
 *       Requires `approval` permission on ShiftRoster Management (`/admin/shift-rosters`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ShiftRoster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: ShiftRoster approval request rejected successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  shiftRosterController.rejectApproval
);

/**
 * @swagger
 * /shift-rosters/active/list:
 *   get:
 *     summary: Get all active shiftRosters
 *     description: |
 *       Retrieve active shiftRosters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by staff_name or shift_day or shift_date or start_time or end_time or store_name
 *         - `sort_by` (string, optional): `id`, `staff_name`, `shift_day`, `shift_date`, `start_time`, `end_time`, `store_name`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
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
 *         description: Active shiftRosters retrieved successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.SHIFT_ROSTERS),
  decryptCustomQueryParams,
  validateRequest(listShiftRostersSchema),
  shiftRosterController.findAllActive
);

/**
 * @swagger
 * /shift-rosters/export/excel:
 *   get:
 *     summary: Export shiftRosters to Excel
 *     description: |
 *       Export filtered shiftRoster data as an Excel (.xlsx) file.
 *       Supports the same filters as the shiftRoster list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by staff_name or shift_day or shift_date or start_time or end_time or store_name
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `staff_name`, `shift_day`, `shift_date`, `start_time`, `end_time`, `store_name`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - ShiftRosters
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportShiftRostersSchema),
  shiftRosterController.exportExcel
);

/**
 * @swagger
 * /shift-rosters/import:
 *   get:
 *     summary: Download shiftRoster import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk shiftRoster import.
 *       Requires `import` permission on ShiftRoster Management (`/admin/shift-rosters`).
 *
 *       **Columns:** `staff_name`, `shift_day`, `shift_date`, `start_time`, `end_time`, `store_name`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - ShiftRosters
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
 *     summary: Import shiftRosters from CSV or Excel
 *     description: |
 *       Upsert shiftRosters from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on ShiftRoster Management (`/admin/shift-rosters`).
 *       Maker-checker follows the existing shiftRoster create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `staff_name`, `shift_day`, `shift_date`, `start_time`, `end_time`, `store_name`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - ShiftRosters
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importShiftRosterTemplateSchema),
  shiftRosterController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.IMPORT),
  upload.importFile('file'),
  shiftRosterController.importFile
);


/**
 * @swagger
 * /shift-rosters:
 *   get:
 *     summary: Get all shiftRosters
 *     description: |
 *       Retrieve shiftRosters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by staff_name or shift_day or shift_date or start_time or end_time or store_name
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `staff_name`, `shift_day`, `shift_date`, `start_time`, `end_time`, `store_name`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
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
 *         description: ShiftRosters retrieved successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.SHIFT_ROSTERS),
  decryptCustomQueryParams,
  validateRequest(listShiftRostersSchema),
  shiftRosterController.findAll
);


/**
 * @swagger
 * /shift-rosters/{id}:
 *   get:
 *     summary: Get shiftRoster by ID
 *     description: |
 *       Retrieve a shiftRoster by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ShiftRoster ID
 *     responses:
 *       200:
 *         description: ShiftRoster retrieved successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.SHIFT_ROSTERS),
  validateRequest(getShiftRosterByIdSchema),
  shiftRosterController.findById
);

/**
 * @swagger
 * /shift-rosters:
 *   post:
 *     summary: Create a new shiftRoster
 *     description: |
 *       Create a new shiftRoster.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `staff_name` (string, required): ShiftRoster staff name
 *         - `shift_day` (string, required): ShiftRoster shift day
 *         - `shift_date` (string, required): ShiftRoster shift date
 *         - `start_time` (string, required): ShiftRoster start time
 *         - `end_time` (string, required): ShiftRoster end time
 *         - `store_name` (string, required): ShiftRoster store name
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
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
 *         description: ShiftRoster created successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createShiftRosterSchema),
  shiftRosterController.create
);

/**
 * @swagger
 * /shift-rosters/{id}:
 *   put:
 *     summary: Update a shiftRoster
 *     description: |
 *       Update an existing shiftRoster.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `staff_name` (string, optional): ShiftRoster staff name
 *         - `shift_day` (string, optional): ShiftRoster shift day
 *         - `shift_date` (string, optional): ShiftRoster shift date
 *         - `start_time` (string, optional): ShiftRoster start time
 *         - `end_time` (string, optional): ShiftRoster end time
 *         - `store_name` (string, optional): ShiftRoster store name
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ShiftRoster ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: ShiftRoster updated successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateShiftRosterSchema),
  shiftRosterController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.SHIFT_ROSTERS,
  updateShiftRosterStatusSchema,
  shiftRosterController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /shift-rosters/{id}:
 *   delete:
 *     summary: Delete a shiftRoster (soft delete)
 *     description: |
 *       Soft delete a shiftRoster by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - ShiftRosters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ShiftRoster ID
 *     responses:
 *       200:
 *         description: ShiftRoster deleted successfully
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
  requirePermission(MenuRoute.SHIFT_ROSTERS, PermissionAction.DELETE),
  validateRequest(deleteShiftRosterSchema),
  shiftRosterController.delete
);

export default router;
