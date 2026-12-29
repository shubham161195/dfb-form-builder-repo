import {
  getPermissionsSchema,
  updatePermissionsSchema,
  exportPermissionsSchema,
} from '@application/validations/permission.schema';
import permissionController from '@controllers/permission.controller';
import { MenuRoute, PermissionAction } from '@application/constants';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import {
  decryptCustomRequestBody,
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { Router } from 'express';

const router = Router();

router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /permissions/me:
 *   get:
 *     summary: Get the current user's effective permissions
 *     description: |
 *       Returns the logged-in user's per-menu action flags for front-end UI gating.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Permissions
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Permissions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/me', authenticate, permissionController.getMyPermissions);

/**
 * @swagger
 * /permissions/export/excel:
 *   get:
 *     summary: Export permissions to Excel
 *     description: |
 *       Export role menu permissions as an Excel (.xlsx) file.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `role_id` (integer, required): Role ID
 *         - `search` (string, optional): Filter menus by name or route
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - Permissions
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
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/export/excel',
  authenticate,
  requirePermission(MenuRoute.PERMISSIONS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportPermissionsSchema),
  permissionController.exportExcel
);

/**
 * @swagger
 * /permissions:
 *   get:
 *     summary: Get permissions for a role
 *     description: |
 *       Retrieve all menu-level permissions for a specific role.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `role_id` (integer, required): Role ID
 *         - `search` (string, optional): Filter menus by name or route
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Permissions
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
 *         description: Permissions retrieved successfully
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
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/',
  authenticate,
  attachPermissions(MenuRoute.PERMISSIONS),
  requirePermission(MenuRoute.PERMISSIONS, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(getPermissionsSchema),
  permissionController.getRolePermissions
);

/**
 * @swagger
 * /permissions:
 *   put:
 *     summary: Update permissions for a role
 *     description: |
 *       Update menu-level permissions for a specific role. Supports select-all and applies business logic rules (if view=false, all other permissions are disabled).
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `role_id` (integer, optional): Role ID (required in body or query when sending permissions array)
 *         - `permissions` (array, required): Items with `menu_id` (integer) and optional flags `view`, `add`, `edit`, `delete`, `export`, `status`, `approval` (boolean or 0/1)
 *       - Alternatively, encrypt a bare permissions array and pass `role_id` in the encrypted query.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Permissions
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
 *         description: Permissions updated successfully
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
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.put(
  '/',
  authenticate,
  requirePermission(MenuRoute.PERMISSIONS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updatePermissionsSchema),
  permissionController.updateRolePermissions
);

export default router;
