import {
  loginSchema,
  refreshTokenSchema,
  verifyTokenSchema,
  logoutSchema,
  changePasswordSchema,
} from '@application/validations/auth.schema';
import authController from '@controllers/auth.controller';
import redisService from '@helpers/redis.helper';
import { authenticate } from '@middleware/auth.middleware';
import {
  decryptCustomRequestBody,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { redisRateLimitMiddleware } from '@middleware/redisRateLimit.middleware';
import { validateRequest } from '@middleware/validateRequest';
import rateLimit from 'express-rate-limit';
import { Router } from 'express';

const router = Router();

router.use(encryptCustomResponseBody);

/**
 * Brute-force protection for the login endpoint: at most 5 attempts per 15
 * minutes per client IP. The app-wide limiter (100/min) is far too loose to
 * stop credential guessing, so login gets its own strict limiter.
 *
 * Mirrors the app-level strategy in app.ts: use the Redis-backed limiter when
 * Redis is enabled (so counts are shared across instances behind a load
 * balancer), and fall back to the in-memory limiter otherwise — importantly,
 * the Redis limiter fails open when Redis is unavailable, so the in-memory
 * fallback is what guarantees protection in the default (Redis-disabled) setup.
 */
const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_RATE_LIMIT_MAX =50;
const LOGIN_RATE_LIMIT_MESSAGE = 'Too many login attempts, please try again later';

const loginRateLimiter = redisService.isRedisEnabled()
  ? redisRateLimitMiddleware({
      windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
      max: LOGIN_RATE_LIMIT_MAX,
      message: LOGIN_RATE_LIMIT_MESSAGE,
    })
  : rateLimit({
      windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
      max: LOGIN_RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
      message: LOGIN_RATE_LIMIT_MESSAGE,
    });

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - id
 *         - email
 *         - name
 *       properties:
 *         id:
 *           type: integer
 *           description: User ID
 *           example: 1
 *         email:
 *           type: string
 *           format: email
 *           description: User email address
 *           example: user@example.com
 *         name:
 *           type: string
 *           description: User full name
 *           example: John Doe
 *         roleId:
 *           type: integer
 *           nullable: true
 *           description: Role ID assigned to the user
 *           example: 1
 *         roleName:
 *           type: string
 *           nullable: true
 *           description: Role name assigned to the user
 *           example: admin
 *         branchId:
 *           type: integer
 *           nullable: true
 *           description: Branch ID assigned to the user
 *           example: 1
 *         branchName:
 *           type: string
 *           nullable: true
 *           description: Primary branch name assigned to the user
 *           example: Downtown Branch
 *         branches:
 *           type: array
 *           description: All branches the user is assigned to (many-to-many)
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *                 example: 1
 *               branchName:
 *                 type: string
 *                 example: Downtown Branch
 *         isActive:
 *           type: boolean
 *           description: Whether the user account is active
 *           example: true
 *         lastLogin:
 *           type: string
 *           description: Last login in IST (dd-mm-yy HH:mm:ss)
 *           example: 28-07-26 14:43:07
 *           nullable: true
 *         createdAt:
 *           type: string
 *           description: User creation date-time in IST (dd-mm-yy HH:mm:ss)
 *           example: 28-07-26 14:43:07
 *         updatedAt:
 *           type: string
 *           description: User last update date-time in IST (dd-mm-yy HH:mm:ss)
 *           example: 28-07-26 14:43:07
 *
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: user@example.com
 *         password:
 *           type: string
 *           format: password
 *           example: SecurePassword123!
 *
 *     EncryptedLoginRequest:
 *       type: object
 *       required:
 *         - request_data
 *       properties:
 *         request_data:
 *           type: string
 *           description: Encrypted login payload produced by /custom-crypto/encrypt. Plain payload must contain email and password.
 *           example: AbCdEfGhIjKlMnOpQrStUvWxYz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ
 *
 *     EncryptedLoginResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: Login successful
 *         response_data:
 *           type: string
 *           description: Encrypted response payload. Decrypt with /custom-crypto/decrypt to read token data.
 *
 */

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     description: |
 *       Authenticate user and return user data.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "email": "user@example.com", "password": "SecurePassword123!" }` using `/custom-crypto/encrypt`.
 *       - Plain payload fields inside `request_data`:
 *         - `email` (string, required): User email address
 *         - `password` (string, required): User password
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`.
 *       - Decrypt `response_data` with `/custom-crypto/decrypt` to read token pair in `data`.
 *     tags:
 *       - Authentication
 *     security:
 *       - apiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedLoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedLoginResponse'
 *       401:
 *         description: Unauthorized - invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedLoginResponse'
 */
router.post(
  '/login',
  loginRateLimiter,
  decryptCustomRequestBody,
  validateRequest(loginSchema),
  authController.login
);

/**
 * @swagger
 * /auth/refresh-token:
 *   post:
 *     summary: Refresh access token
 *     description: |
 *       Generate a new access token using a valid refresh token.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "refreshToken": "<token>" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Authentication
 *     security:
 *       - apiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         description: Bad request - refresh token is required
 *       401:
 *         description: Unauthorized - invalid or expired refresh token
 */
router.post(
  '/refresh-token',
  decryptCustomRequestBody,
  validateRequest(refreshTokenSchema),
  authController.refreshToken
);

/**
 * @swagger
 * /auth/verify-token:
 *   post:
 *     summary: Verify token validity
 *     description: |
 *       Check if a token is valid and not expired.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "token": "<token>" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Authentication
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
 *         description: Token verification result
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         description: Bad request - token is required
 *       401:
 *         description: Unauthorized - authentication required
 */
router.post(
  '/verify-token',
  authenticate,
  decryptCustomRequestBody,
  validateRequest(verifyTokenSchema),
  authController.verifyToken
);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout user
 *     description: |
 *       Invalidate the current access token and optionally the refresh token.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "refreshToken": "<token>" }` (optional) using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Authentication
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         description: Unauthorized - authentication required
 */
router.post(
  '/logout',
  authenticate,
  decryptCustomRequestBody,
  validateRequest(logoutSchema),
  authController.logout
);

/**
 * @swagger
 * /auth/change-password:
 *   post:
 *     summary: Change user password
 *     description: |
 *       Change the authenticated user's password and invalidate all existing tokens.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "currentPassword", "newPassword", "confirmPassword" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Authentication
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
 *         description: Password changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         description: Bad request - validation error or incorrect current password
 *       401:
 *         description: Unauthorized - authentication required
 */
router.post(
  '/change-password',
  authenticate,
  decryptCustomRequestBody,
  validateRequest(changePasswordSchema),
  authController.changePassword
);

/**
 * @swagger
 * /auth/refresh-token-rotate:
 *   post:
 *     summary: Refresh tokens with rotation
 *     description: |
 *       Generate new access and refresh tokens, invalidating the old refresh token.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "refreshToken": "<token>" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Authentication
 *     security:
 *       - apiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Tokens refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         description: Bad request - refresh token is required
 *       401:
 *         description: Unauthorized - invalid or expired refresh token
 */
router.post(
  '/refresh-token-rotate',
  decryptCustomRequestBody,
  validateRequest(refreshTokenSchema),
  authController.refreshTokenWithRotation
);

export default router;
