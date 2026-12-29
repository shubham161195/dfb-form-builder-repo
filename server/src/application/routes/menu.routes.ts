import {
  createMenuSchema,
  updateMenuSchema,
  getMenuByIdSchema,
  deleteMenuSchema,
  listMenusSchema,
  reorderMenusSchema,
  getMenuChildrenSchema,
  exportMenusSchema,
} from '@application/validations/menu.schema';
import { updateMenuStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import menuController from '@controllers/menu.controller';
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
 * /menus/import:
 *   get:
 *     summary: Download menu import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk menu import.
 *       Requires `import` permission on Menu Management (`/admin/menus`).
 *
 *       **Columns:** `name`, `route`, `parent_route`, `icon`, `sort_order`, `is_active`
 *       **Upsert key:** `route`
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - Menus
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
 *     summary: Import menus from CSV or Excel
 *     description: |
 *       Upsert menus from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on Menu Management (`/admin/menus`).
 *       Maker-checker follows the existing menu create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** `route`
 *       **Columns:** `name`, `route`, `parent_route`, `icon`, `sort_order`, `is_active`
 *       Optional `parent_route` must resolve when provided.
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - Menus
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
  requirePermission(MenuRoute.MENUS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importTemplateSchema),
  menuController.downloadImportTemplate
);
router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.MENUS, PermissionAction.IMPORT),
  upload.importFile('file'),
  menuController.importFile
);

/**
 * @swagger
 * /menus/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a menu approval request
 *     description: |
 *       Approve a pending menu create/update/delete request and apply the changes.
 *       Requires `approval` permission on Menu Management (`/admin/menus`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Menu approval request approved successfully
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
  requirePermission(MenuRoute.MENUS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  menuController.approveApproval
);

/**
 * @swagger
 * /menus/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a menu approval request
 *     description: |
 *       Reject a pending menu create/update/delete request.
 *       Requires `approval` permission on Menu Management (`/admin/menus`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid menu route" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Menu approval request rejected successfully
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
  requirePermission(MenuRoute.MENUS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  menuController.rejectApproval
);

/**
 * @swagger
 * /menus/active/list:
 *   get:
 *     summary: Get active menus
 *     description: |
 *       Retrieve active menus with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or route
 *         - `parent_id` (integer|null, optional): Filter by parent ID (use `null` for root menus)
 *         - `sort_by` (string, optional): `name`, `route`, `sort_order`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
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
 *         description: Active menus retrieved successfully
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
  requirePermission(MenuRoute.MENUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.MENUS),
  decryptCustomQueryParams,
  validateRequest(listMenusSchema),
  menuController.findAllActive
);

/**
 * @swagger
 * /menus/tree:
 *   get:
 *     summary: Get menu tree
 *     description: |
 *       Retrieve hierarchical menu structure for navigation.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `active_only` (boolean, optional): Filter only active menus (default true)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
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
 *         description: Menu tree retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/tree', authenticate, decryptCustomQueryParams, menuController.findMenuTree);

/**
 * @swagger
 * /menus/export/excel:
 *   get:
 *     summary: Export menus to Excel
 *     description: |
 *       Export filtered menu data as an Excel (.xlsx) file.
 *       Supports the same filters as the menu list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by name or route
 *         - `is_active` (boolean, optional): Filter by active status
 *         - `status` (string, optional): `active` or `inactive`
 *         - `parent_id` (integer|null, optional): Filter by parent ID
 *         - `sort_by` (string, optional): `name`, `route`, `sort_order`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - Menus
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
  requirePermission(MenuRoute.MENUS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportMenusSchema),
  menuController.exportExcel
);

/**
 * @swagger
 * /menus:
 *   get:
 *     summary: Get all menus
 *     description: |
 *       Retrieve all menus with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or route
 *         - `is_active` (boolean, optional): Filter by active status
 *         - `status` (string, optional): `active` or `inactive`
 *         - `parent_id` (integer|null, optional): Filter by parent ID (use `null` for root menus)
 *         - `sort_by` (string, optional): `name`, `route`, `sort_order`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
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
 *         description: Menus retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/',
  authenticate,
  requirePermission(MenuRoute.MENUS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.MENUS),
  decryptCustomQueryParams,
  validateRequest(listMenusSchema),
  menuController.findAll
);

/**
 * @swagger
 * /menus/{id}/children:
 *   get:
 *     summary: Get children of a menu
 *     description: |
 *       Retrieve all child menus of a parent menu.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Parent Menu ID
 *     responses:
 *       200:
 *         description: Menu children retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/:id/children',
  authenticate,
  validateRequest(getMenuChildrenSchema),
  menuController.findChildren
);

/**
 * @swagger
 * /menus/{id}:
 *   get:
 *     summary: Get menu by ID
 *     description: |
 *       Retrieve a menu by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu ID
 *     responses:
 *       200:
 *         description: Menu retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.MENUS, PermissionAction.VIEW),
  validateRequest(getMenuByIdSchema),
  menuController.findById
);

/**
 * @swagger
 * /menus:
 *   post:
 *     summary: Create a new menu
 *     description: |
 *       Create a new menu item.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, required): Menu name
 *         - `route` (string, required): Menu route/path
 *         - `icon` (string, optional): Menu icon
 *         - `parent_id` (integer, optional): Parent menu ID (null for root menus)
 *         - `sort_order` (integer, optional): Display order (default 0)
 *         - `is_active` (boolean, optional): Active status (default true)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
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
 *         description: Menu created successfully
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
  requirePermission(MenuRoute.MENUS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createMenuSchema),
  menuController.create
);

/**
 * @swagger
 * /menus/reorder:
 *   put:
 *     summary: Reorder menus
 *     description: |
 *       Update sort order for multiple menus.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `menu_orders` (array, required): Items with `id` (integer) and `sort_order` (integer)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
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
 *         description: Menus reordered successfully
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
router.put(
  '/reorder',
  authenticate,
  requirePermission(MenuRoute.MENUS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(reorderMenusSchema),
  menuController.reorderMenus
);

/**
 * @swagger
 * /menus/{id}:
 *   put:
 *     summary: Update a menu
 *     description: |
 *       Update an existing menu item.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `name` (string, optional): Menu name
 *         - `route` (string, optional): Menu route/path
 *         - `icon` (string, optional): Menu icon
 *         - `parent_id` (integer, optional): Parent menu ID
 *         - `sort_order` (integer, optional): Display order
 *         - `is_active` (boolean, optional): Active status
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Menu updated successfully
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
  requirePermission(MenuRoute.MENUS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateMenuSchema),
  menuController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.MENUS,
  updateMenuStatusSchema,
  menuController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /menus/{id}:
 *   delete:
 *     summary: Delete a menu (soft delete)
 *     description: |
 *       Soft delete a menu by setting deleted_at. The record is excluded from list APIs.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Menus
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu ID
 *     responses:
 *       200:
 *         description: Menu deleted successfully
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
  requirePermission(MenuRoute.MENUS, PermissionAction.DELETE),
  validateRequest(deleteMenuSchema),
  menuController.delete
);

export default router;
