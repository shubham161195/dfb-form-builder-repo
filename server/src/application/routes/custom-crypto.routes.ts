import customCryptoController from '@controllers/custom-crypto.controller';
import { validateRequest } from '@middleware/validateRequest';
import {
  decryptQuerySchema,
  decryptRequestSchema,
  encryptQuerySchema,
  encryptRequestSchema,
} from '@application/validations/custom-crypto.schema';
import { Router } from 'express';

const router = Router();

/**
 * @swagger
 * /custom-crypto/encrypt:
 *   post:
 *     summary: Encrypt request payload
 *     description: Encrypt a plain JSON payload into request_data using the custom base62 token method
 *     tags:
 *       - Custom Crypto
 *     security:
 *       - apiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: admin@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: password123
 *               slug:
 *                 type: string
 *                 description: Optional custom token slug
 *           example:
 *             email: admin@example.com
 *             password: password123
 *     responses:
 *       200:
 *         description: Payload encrypted successfully
 */
router.post('/encrypt', validateRequest(encryptRequestSchema), customCryptoController.encryptRequest);

/**
 * @swagger
 * /custom-crypto/decrypt:
 *   post:
 *     summary: Decrypt request payload
 *     description: Decrypt request_data back to plain JSON
 *     tags:
 *       - Custom Crypto
 *     security:
 *       - apiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - request_data
 *             properties:
 *               request_data:
 *                 type: string
 *                 description: Encrypted request token produced by /custom-crypto/encrypt
 *                 example: AbCdEfGhIjKlMnOpQrStUvWxYz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ
 *     responses:
 *       200:
 *         description: Payload decrypted successfully
 */
router.post('/decrypt', validateRequest(decryptRequestSchema), customCryptoController.decryptRequest);

/**
 * @swagger
 * /custom-crypto/encrypt-query:
 *   post:
 *     summary: Encrypt query parameters
 *     description: |
 *       Encrypt plain query fields into `request_data` for GET endpoints.
 *       Use the returned `query_string` on list/detail APIs, e.g. `/users?request_data=...`.
 *     tags:
 *       - Custom Crypto
 *     security:
 *       - apiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - page
 *             properties:
 *               page:
 *                 type: integer
 *                 example: 1
 *               limit:
 *                 type: integer
 *                 example: 10
 *               status:
 *                 type: string
 *                 example: pending
 *               slug:
 *                 type: string
 *                 description: Optional custom token slug
 *           example:
 *             page: 1
 *             limit: 10
 *             status: pending
 *     responses:
 *       200:
 *         description: Query parameters encrypted successfully
 */
router.post('/encrypt-query', validateRequest(encryptQuerySchema), customCryptoController.encryptQuery);

/**
 * @swagger
 * /custom-crypto/decrypt-query:
 *   post:
 *     summary: Decrypt query parameters
 *     description: Decrypt `request_data` back to a plain query object
 *     tags:
 *       - Custom Crypto
 *     security:
 *       - apiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - request_data
 *             properties:
 *               request_data:
 *                 type: string
 *                 description: Encrypted query token from /custom-crypto/encrypt-query
 *     responses:
 *       200:
 *         description: Query parameters decrypted successfully
 */
router.post('/decrypt-query', validateRequest(decryptQuerySchema), customCryptoController.decryptQuery);

export default router;
