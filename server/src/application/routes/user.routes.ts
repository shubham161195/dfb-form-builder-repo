import {
  createUserSchema,
  updateUserSchema,
  getUserByIdSchema,
  deleteUserSchema,
  listUsersSchema,
  exportUsersSchema,
  approveUserApprovalSchema,
  rejectUserApprovalSchema,
} from '@application/validations/user.schema';
import { updateUserStatusSchema } from '@application/validations/entity-status.schema';
import userController from '@controllers/user.controller';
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
 * /users/import:
 *   get:
 *     summary: Download user import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk user import.
 *       Requires `import` permission on User Management (`/admin/users`).
 *
 *       **Columns:** `name`, `email`, `mobile`, `mobile_no2`, `remarks`, `password`,
 *       `role_name`, `branch_code`, `status`
 *       **Upsert key:** `email`
 *       `password` is required on create; optional on update.
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - Users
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
 *     summary: Import users from CSV or Excel
 *     description: |
 *       Upsert users from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on User Management (`/admin/users`).
 *       Maker-checker follows the existing user create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** `email`
 *       **Columns:** `name`, `email`, `mobile`, `mobile_no2`, `remarks`, `password`,
 *       `role_name`, `branch_code`, `status`
 *       `password` required for new users; leave empty to keep existing password on update.
 *       `role_name` / `branch_code` must resolve when provided.
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - Users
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
  requirePermission(MenuRoute.USERS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importTemplateSchema),
  userController.downloadImportTemplate
);
router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.USERS, PermissionAction.IMPORT),
  upload.importFile('file'),
  userController.importFile
);

/**
 * @swagger
 * components:
 *   schemas:
 *     ApprovalSubmitResponse:
 *       type: object
 *       description: Returned when a mutation is submitted for approval instead of applied immediately
 *       properties:
 *         approvalRequestId:
 *           type: integer
 *           example: 11
 *         requestNo:
 *           type: string
 *           example: APR-2026-000011
 *         status:
 *           type: string
 *           enum: [pending]
 *           example: pending
 *         entityType:
 *           type: string
 *           example: USER
 *         entityId:
 *           type: integer
 *           nullable: true
 *           description: Present for update/delete submissions
 *           example: 5
 *         autoApproved:
 *           type: boolean
 *           example: false
 *     UserBranchSummary:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 3
 *         branch_name:
 *           type: string
 *           example: North Region
 *     UserResponse:
 *       type: object
 *       description: Full user detail returned by create/get/update (decrypted response_data)
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         name:
 *           type: string
 *           example: Jane Doe
 *         email:
 *           type: string
 *           format: email
 *           example: jane@example.com
 *         mobile:
 *           type: string
 *           nullable: true
 *           example: "9876543210"
 *         mobile_no2:
 *           type: string
 *           nullable: true
 *           description: Secondary mobile number
 *           example: "9123456780"
 *         remarks:
 *           type: string
 *           nullable: true
 *           description: Free-text notes (max 2000 characters)
 *           example: VIP customer
 *         photo_id:
 *           type: integer
 *           nullable: true
 *           description: FileMetadata id from the file upload API
 *           example: 42
 *         role_id:
 *           type: integer
 *           nullable: true
 *         role_name:
 *           type: string
 *           nullable: true
 *         shift_id:
 *           type: integer
 *           nullable: true
 *           description: Primary shift id
 *         shift_name:
 *           type: string
 *           nullable: true
 *         branches:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/UserBranchSummary'
 *         status:
 *           type: string
 *           enum: [active, inactive]
 *         record_approval_status:
 *           type: string
 *         pending_request_id:
 *           type: integer
 *           nullable: true
 *         last_login:
 *           type: string
 *           description: Last login in IST (dd-mm-yy HH:mm:ss); null if never logged in
 *           nullable: true
 *           example: 28-07-26 14:43:07
 *         created_at:
 *           type: string
 *           description: Created date-time in IST (dd-mm-yy HH:mm:ss)
 *           example: 28-07-26 14:43:07
 *         updated_at:
 *           type: string
 *           description: Updated date-time in IST (dd-mm-yy HH:mm:ss)
 *           example: 28-07-26 14:43:07
 *     UserSummary:
 *       type: object
 *       description: User row in list responses (decrypted response_data.data[])
 *       properties:
 *         id:
 *           type: integer
 *         name:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         mobile_no2:
 *           type: string
 *           nullable: true
 *         remarks:
 *           type: string
 *           nullable: true
 *         photo_id:
 *           type: integer
 *           nullable: true
 *         role_id:
 *           type: integer
 *           nullable: true
 *         role_name:
 *           type: string
 *           nullable: true
 *         shift_id:
 *           type: integer
 *           nullable: true
 *         shift_name:
 *           type: string
 *           nullable: true
 *         branches:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/UserBranchSummary'
 *         status:
 *           type: string
 *           enum: [active, inactive]
 *         record_approval_status:
 *           type: string
 *         pending_request_id:
 *           type: integer
 *           nullable: true
 *         approval:
 *           $ref: '#/components/schemas/UserRowApproval'
 *     UserRowApproval:
 *       type: object
 *       description: Pending approval state attached to a user list row
 *       properties:
 *         hasPending:
 *           type: boolean
 *           example: true
 *         requestId:
 *           type: integer
 *           example: 11
 *         requestNo:
 *           type: string
 *           example: APR-2026-000011
 *         action:
 *           type: string
 *           enum: [create, update, delete]
 *           example: update
 *         status:
 *           type: string
 *           enum: [pending]
 *           example: pending
 *         makerId:
 *           type: integer
 *           example: 2
 *         makerName:
 *           type: string
 *           nullable: true
 *           example: Alice Maker
 *         makerEmail:
 *           type: string
 *           nullable: true
 *           example: alice@example.com
 *         submittedAt:
 *           type: string
 *           format: date-time
 *         changedFields:
 *           type: array
 *           items:
 *             type: string
 *         proposedData:
 *           type: object
 *           properties:
 *             roleId:
 *               type: integer
 *             roleName:
 *               type: string
 *               nullable: true
 *             branchId:
 *               type: integer
 *             branchName:
 *               type: string
 *               nullable: true
 *             mobile_no2:
 *               type: string
 *               nullable: true
 *             remarks:
 *               type: string
 *               nullable: true
 *             photo_id:
 *               type: integer
 *               nullable: true
 *         previousData:
 *           type: object
 *           properties:
 *             roleId:
 *               type: integer
 *             roleName:
 *               type: string
 *               nullable: true
 *             branchId:
 *               type: integer
 *             branchName:
 *               type: string
 *               nullable: true
 *             mobile_no2:
 *               type: string
 *               nullable: true
 *             remarks:
 *               type: string
 *               nullable: true
 *             photo_id:
 *               type: integer
 *               nullable: true
 *     PendingUserCreateApproval:
 *       type: object
 *       description: Pending user create request (not yet in user table)
 *       properties:
 *         requestId:
 *           type: integer
 *           example: 12
 *         requestNo:
 *           type: string
 *           example: APR-2026-000012
 *         action:
 *           type: string
 *           enum: [create]
 *         status:
 *           type: string
 *           enum: [pending]
 *         makerId:
 *           type: integer
 *         makerName:
 *           type: string
 *           nullable: true
 *         makerEmail:
 *           type: string
 *           nullable: true
 *         submittedAt:
 *           type: string
 *           format: date-time
 *         proposedData:
 *           type: object
 *           properties:
 *             name:
 *               type: string
 *             email:
 *               type: string
 *             mobile:
 *               type: string
 *               nullable: true
 *             mobile_no2:
 *               type: string
 *               nullable: true
 *             remarks:
 *               type: string
 *               nullable: true
 *             photo_id:
 *               type: integer
 *               nullable: true
 *             role_id:
 *               type: integer
 *               nullable: true
 *             branch_ids:
 *               type: array
 *               items:
 *                 type: integer
 */

/**
 * @swagger
 * /users/active/list:
 *   get:
 *     summary: Get active users
 *     description: |
 *       Retrieve active users with pagination and filtering.
 *
 *       **Branch access:** Non–super-admin actors only see users whose assigned
 *       `branch_ids` overlap the actor's accessible
 *       branches. Super Admin sees all. Users with no branch assignment are hidden
 *       from non–super-admins.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or email
 *         - `sort_by` (string, optional): `id`, `name`, `email`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *       - Decrypted items match `#/components/schemas/UserResponse` (without password).
 *     tags:
 *       - Users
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
 *         description: Active users retrieved successfully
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
  attachPermissions(MenuRoute.USERS),
  requirePermission(MenuRoute.USERS, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(listUsersSchema),
  userController.findAllActive
);

/**
 * @swagger
 * /users/export/excel:
 *   get:
 *     summary: Export users to Excel
 *     description: |
 *       Export filtered user data as an Excel (.xlsx) file.
 *       Supports the same filters as the user list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Branch access:** Same overlap scoping as the user list — non–super-admins
 *       only export users in their accessible branches.
 *
 *       **Columns include:** id, name, email, mobile, mobile_no2, remarks, photo_id,
 *       role, primary branch, branch count, status, last login, created/updated.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by name, email, or mobile
 *         - `status` (string, optional): `active` or `inactive`
 *         - `role_id` (integer, optional): Filter by role ID
 *         - `branch_id` (integer, optional): Filter by primary branch ID
 *         - `sort_by` (string, optional): `id`, `name`, `email`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - Users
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
  requirePermission(MenuRoute.USERS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportUsersSchema),
  userController.exportExcel
);

/**
 * @swagger
 * /users/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a user approval request
 *     description: |
 *       Approve a pending user create/update/delete request and apply the changes.
 *       Requires `approval` permission on User Management (`/admin/users`).
 *       The maker cannot approve their own request.
 *
 *       **Branch access:** Non–super-admins may only approve requests whose target
 *       user (update/delete) or proposed `branch_ids` (create) fall
 *       within their accessible branches. Out-of-scope requests return **404**.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Users
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: User approval request ID (from `approval.requestId` or `pendingCreates`)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: User approval request approved successfully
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
  requirePermission(MenuRoute.USERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveUserApprovalSchema),
  userController.approveApproval
);

/**
 * @swagger
 * /users/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a user approval request
 *     description: |
 *       Reject a pending user create/update/delete request.
 *       Requires `approval` permission on User Management (`/admin/users`).
 *       The maker cannot reject their own request.
 *
 *       **Branch access:** Same scoping rules as approve — out-of-scope requests return **404**.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Missing branch assignment" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Users
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: User approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: User approval request rejected successfully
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
  requirePermission(MenuRoute.USERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectUserApprovalSchema),
  userController.rejectApproval
);

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users
 *     description: |
 *       Retrieve users with pagination, filtering, and sorting.
 *       By default includes pending approval info on each row (`approval`) plus
 *       `pendingCreates` for new users awaiting approval. Approve or reject via
 *       `POST /users/approvals/{requestId}/approve|reject` using `approval.requestId`.
 *       Set `include_approval=false` to skip approval queries.
 *
 *       **Branch access:** Non–super-admin actors only see users (and pending creates)
 *       whose assigned `branch_ids` overlap their accessible
 *       branches. Super Admin sees all. Users / pending creates with no branch
 *       assignment are hidden from non–super-admins.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or email
 *         - `status` (string, optional): Filter by user status
 *         - `sort_by` (string, optional): `id`, `name`, `email`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *         - `include_approval` (string, optional): `true` or `false` (default true)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *       - Decrypted `data[]` items match `#/components/schemas/UserSummary`.
 *       - Decrypted `pending_creates[]` items match `#/components/schemas/PendingUserCreateApproval`.
 *     tags:
 *       - Users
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
 *         description: Users retrieved successfully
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
  attachPermissions(MenuRoute.USERS),
  requirePermission(MenuRoute.USERS, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(listUsersSchema),
  userController.findAll
);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get a user by ID
 *     description: |
 *       Retrieve user details for the specified ID.
 *
 *       **Branch access:** Non–super-admins receive **404** if the user is outside
 *       their accessible branches (same message as a missing user).
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *       - Decrypted payload matches `#/components/schemas/UserResponse`.
 *     tags:
 *       - Users
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User retrieved successfully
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
  attachPermissions(MenuRoute.USERS),
  requirePermission(MenuRoute.USERS, PermissionAction.VIEW),
  validateRequest(getUserByIdSchema),
  userController.findById
);

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a new user
 *     description: |
 *       Create a new user. Subject to the USER create approval policy:
 *       - **201** — applied immediately when auto-approved (maker has approval permission or policy skips approval)
 *       - **202** — submitted for approval; use `GET /approval-requests/mine` or `POST /users/approvals/{requestId}/approve` to complete
 *
 *       **Branch access:** Non–super-admins may only assign `branch_ids`
 *       within their accessible branches. Invalid photo or branch ids return **404**.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, required): User name
 *         - `email` (string, required): Email address
 *         - `password` (string, required): Password
 *         - `mobile` (string|null, optional): Mobile number (max 15)
 *         - `mobile_no2` (string|null, optional): Secondary mobile number (max 15)
 *         - `remarks` (string|null, optional): Notes (max 2000 characters)
 *         - `photo_id` (integer|null, optional): Existing FileMetadata id from file upload
 *         - `role_id` (integer, optional): Role ID
 *         - `shift_id` (integer, optional): Primary shift ID
 *         - `branch_ids` (array of integers, optional): Branch IDs to assign
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *       - On **201**, decrypted user matches `#/components/schemas/UserResponse`.
 *     tags:
 *       - Users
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
 *         description: User created successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: User creation submitted for approval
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
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/',
  authenticate,
  requirePermission(MenuRoute.USERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createUserSchema),
  userController.create
);

/**
 * @swagger
 * /users/{id}:
 *   put:
 *     summary: Update a user
 *     description: |
 *       Update an existing user. Subject to the USER update approval policy:
 *       - **200** — applied immediately when auto-approved
 *       - **202** — submitted for approval; approve via `POST /users/approvals/{requestId}/approve`
 *       Returns **409** if the record was modified by another user (stale version).
 *
 *       **Branch access:** Non–super-admins receive **404** if the target user is
 *       outside their accessible branches. Assigned `branch_ids` and
 *       `photo_id` must also be accessible/valid.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, optional): User name
 *         - `email` (string, optional): Email address
 *         - `mobile` (string|null, optional): Mobile number (max 15)
 *         - `mobile_no2` (string|null, optional): Secondary mobile number (max 15)
 *         - `remarks` (string|null, optional): Notes (max 2000 characters)
 *         - `photo_id` (integer|null, optional): Existing FileMetadata id (null clears photo)
 *         - `role_id` (integer, optional): Role ID
 *         - `shift_id` (integer, optional): Primary shift ID
 *         - `branch_ids` (array of integers, optional): Branch IDs to assign
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *       - On **200**, decrypted user matches `#/components/schemas/UserResponse`.
 *     tags:
 *       - Users
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: User updated successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: User update submitted for approval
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
  requirePermission(MenuRoute.USERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateUserSchema),
  userController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.USERS,
  updateUserStatusSchema,
  userController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     summary: Delete a user
 *     description: |
 *       Soft-delete a user by setting deleted_at. Subject to the USER delete approval policy:
 *       - **200** — applied immediately when auto-approved
 *       - **202** — submitted for approval; approve via `POST /users/approvals/{requestId}/approve`
 *
 *       **Branch access:** Non–super-admins receive **404** if the user is outside
 *       their accessible branches.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Users
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deleted successfully (auto-approved)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       202:
 *         description: User deletion submitted for approval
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
router.delete(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.USERS, PermissionAction.DELETE),
  validateRequest(deleteUserSchema),
  userController.delete
);

export default router;
