
/**
 * Login History Routes
 * Read-only admin API for the user login audit trail.
 * Mounted at /login-history (full path: /api/v1/login-history).
 */

import { listLoginHistorySchema } from '@application/validations/login-history.schema';
import loginHistoryController from '@controllers/login-history.controller';
import { MenuRoute, PermissionAction } from '@application/constants';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import {
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { Router } from 'express';

const router = Router();

/** Encrypt all responses from this router */
router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /login-history:
 *   get:
 *     summary: Get user login history
 *     description: |
 *       Retrieve the user login audit trail with pagination and filtering.
 *       Requires `view` permission on Login History (`/admin/login-history`).
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `per_page` (integer, optional): Items per page (default 10)
 *         - `user_id` (integer, optional): Filter by a specific user
 *         - `status` (string, optional): `success` or `failed`
 *         - `from` (string, optional): ISO date-time lower bound (converted to Unix seconds)
 *         - `to` (string, optional): ISO date-time upper bound (converted to Unix seconds)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Login History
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
 *         description: Login history retrieved successfully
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
  '/',
  authenticate,
  requirePermission(MenuRoute.LOGIN_HISTORY, PermissionAction.VIEW),
  attachPermissions(MenuRoute.LOGIN_HISTORY),
  decryptCustomQueryParams,
  validateRequest(listLoginHistorySchema),
  loginHistoryController.findAll
);

export default router;
