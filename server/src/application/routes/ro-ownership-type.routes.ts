import { listRoOwnershipTypesSchema } from '@application/validations/ro-ownership-type.schema';
import roOwnershipTypeController from '@controllers/ro-ownership-type.controller';
import { MenuRoute, PermissionAction } from '@application/constants';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import { validateRequest } from '@middleware/validateRequest';
import {
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { Router } from 'express';
const router = Router();
router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /ro-ownership-types/active/list:
 *   get:
 *     summary: Get active ro_ownership_types
 *     description: |
 *       Retrieve active ro_ownership_types with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by name or description
 *         - `sort_by` (string, optional): `id`, `name`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Ro_ownership-types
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
 *         description: Active ro_ownership_types retrieved successfully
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
  requirePermission(MenuRoute.RO_OWNERSHIP_TYPES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.RO_OWNERSHIP_TYPES),
  decryptCustomQueryParams,
  validateRequest(listRoOwnershipTypesSchema),
  roOwnershipTypeController.findAllActive
);

export default router;
