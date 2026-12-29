'use strict';

import branchMasterController from '@controllers/branch-master.controller';
import { authenticate } from '@middleware/auth.middleware';
import { encryptCustomResponseBody } from '@middleware/encryptDecrypt.middleware';
import { Router } from 'express';

const router = Router();

router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /branch/menucard:
 *   get:
 *     summary: Get menu card for the logged-in user's branch
 *     description: |
 *       Resolves `branch_id` from the authenticated user's first assigned branch (`branches[0]`)
 *       and returns the linked menu card from `menu_card_masters`.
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
 *         description: Menu card retrieved successfully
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
router.get('/menucard', authenticate, branchMasterController.findMenuCardForLoggedInUser);

export default router;
