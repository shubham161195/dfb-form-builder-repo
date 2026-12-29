import {
  uploadFileSchema,
  updateFileSchema,
  listFilesSchema,
  getDownloadUrlSchema,
  presignedUploadUrlSchema,
  deleteFileSchema,
  fileIdParamSchema,
  statisticsSchema,
} from '@application/validations/file-upload.schema';
import fileUploadController from '@controllers/file-upload.controller';
import { authenticate } from '@middleware/auth.middleware';
import {
  decryptCustomRequestBody,
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { upload } from '@middleware/upload.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { Router } from 'express';

const router = Router();

router.use(encryptCustomResponseBody);

/**
 * @swagger
 * /files:
 *   get:
 *     summary: List all files
 *     description: |
 *       Retrieve files with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page`, `limit`, `category`, `mimeType`, `status`, `sortBy`, `sortOrder`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: Files retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 */
router.get(
  '/',
  decryptCustomQueryParams,
  validateRequest(listFilesSchema),
  fileUploadController.findAll
);

/**
 * @swagger
 * /files/my-files:
 *   get:
 *     summary: Get current user's files
 *     description: |
 *       Retrieve files uploaded by the authenticated user.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page`, `limit`, `category`, `status`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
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
 *         description: User files retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/my-files',
  authenticate,
  decryptCustomQueryParams,
  validateRequest(listFilesSchema),
  fileUploadController.findMyFiles
);

/**
 * @swagger
 * /files/statistics:
 *   get:
 *     summary: Get storage statistics
 *     description: |
 *       Get file storage statistics (total files, size by category).
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `forUser` (string, optional): `'true'` or `'false'` for current-user-only stats
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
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
 *         description: Statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 */
router.get(
  '/statistics',
  authenticate,
  decryptCustomQueryParams,
  validateRequest(statisticsSchema),
  fileUploadController.getStatistics
);

/**
 * @swagger
 * /files/{id}:
 *   get:
 *     summary: Get file by ID
 *     description: |
 *       Retrieve file metadata by ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: File ID
 *     responses:
 *       200:
 *         description: File retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         description: File not found
 */
router.get('/:id', validateRequest(fileIdParamSchema), fileUploadController.findById);

/**
 * @swagger
 * /files/{id}/download:
 *   get:
 *     summary: Download file
 *     description: |
 *       Download file content directly (binary stream, not encrypted).
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: File ID
 *     responses:
 *       200:
 *         description: File download started
 *       404:
 *         description: File not found
 */
router.get('/:id/download', validateRequest(fileIdParamSchema), fileUploadController.download);

/**
 * @swagger
 * /files/{id}/download-url:
 *   get:
 *     summary: Get presigned download URL
 *     description: |
 *       Get a temporary presigned URL for downloading.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `expiresIn` (integer, optional): URL expiration time in seconds (default 3600)
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: File ID
 *       - in: query
 *         name: request_data
 *         required: true
 *         schema:
 *           type: string
 *         description: Encrypted query payload from POST /custom-crypto/encrypt
 *     responses:
 *       200:
 *         description: Download URL generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         description: File not found
 */
router.get(
  '/:id/download-url',
  decryptCustomQueryParams,
  validateRequest(getDownloadUrlSchema),
  fileUploadController.getDownloadUrl
);

/**
 * @swagger
 * /files:
 *   post:
 *     summary: Upload a file
 *     description: |
 *       Upload a single file (multipart/form-data, not encrypted).
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: File to upload
 *               description:
 *                 type: string
 *                 description: File description
 *               metadata:
 *                 type: string
 *                 description: Additional metadata (JSON string)
 *               prefix:
 *                 type: string
 *                 description: Storage path prefix
 *     responses:
 *       201:
 *         description: File uploaded successfully
 *       400:
 *         description: No file uploaded or invalid file type
 */
router.post(
  '/',
  authenticate,
  upload.single('file'),
  validateRequest(uploadFileSchema),
  fileUploadController.upload
);

/**
 * @swagger
 * /files/multiple:
 *   post:
 *     summary: Upload multiple files
 *     description: |
 *       Upload multiple files at once, max 10 (multipart/form-data, not encrypted).
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - files
 *             properties:
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Files to upload
 *               prefix:
 *                 type: string
 *                 description: Storage path prefix
 *     responses:
 *       201:
 *         description: Files uploaded successfully
 *       400:
 *         description: No files uploaded
 */
router.post(
  '/multiple',
  authenticate,
  upload.multiple('files', 10),
  fileUploadController.uploadMultiple
);

/**
 * @swagger
 * /files/presigned-upload:
 *   post:
 *     summary: Get presigned upload URL
 *     description: |
 *       Get a temporary presigned URL for direct upload to storage.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "filename", "mimeType", "expiresIn" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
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
 *         description: Upload URL generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 */
router.post(
  '/presigned-upload',
  authenticate,
  decryptCustomRequestBody,
  validateRequest(presignedUploadUrlSchema),
  fileUploadController.getPresignedUploadUrl
);

/**
 * @swagger
 * /files/{id}:
 *   put:
 *     summary: Update file metadata
 *     description: |
 *       Update file metadata (description, category, status).
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `description`, `metadata`, `category`, `status`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: File ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: File updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         description: File not found
 */
router.put(
  '/:id',
  authenticate,
  decryptCustomRequestBody,
  validateRequest(updateFileSchema),
  fileUploadController.update
);

/**
 * @swagger
 * /files/{id}:
 *   delete:
 *     summary: Delete file (soft delete)
 *     description: |
 *       Soft delete a file by marking it as deleted.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: File ID
 *     responses:
 *       200:
 *         description: File deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         description: File not found
 */
router.delete('/:id', authenticate, validateRequest(deleteFileSchema), fileUploadController.delete);

/**
 * @swagger
 * /files/{id}/permanent:
 *   delete:
 *     summary: Permanently delete file
 *     description: |
 *       Hard delete file from storage and database.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Files
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: File ID
 *     responses:
 *       200:
 *         description: File permanently deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       404:
 *         description: File not found
 */
router.delete(
  '/:id/permanent',
  authenticate,
  validateRequest(deleteFileSchema),
  fileUploadController.hardDelete
);

export default router;
