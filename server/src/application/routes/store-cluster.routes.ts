
import {
  createStoreClusterSchema,
  updateStoreClusterSchema,
  getStoreClusterByIdSchema,
  deleteStoreClusterSchema,
  listStoreClustersSchema,
  exportStoreClustersSchema,
  importStoreClusterTemplateSchema,

} from '@application/validations/store-cluster.schema';
import { updateStoreClusterStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import storeClusterController from '@controllers/store-cluster.controller';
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
 * /store-clusters/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a storeCluster approval request
 *     description: |
 *       Approve a pending storeCluster create/update/delete request and apply the changes.
 *       Requires `approval` permission on StoreCluster Management (`/admin/store-clusters`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreCluster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreCluster approval request approved successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  storeClusterController.approveApproval
);

/**
 * @swagger
 * /store-clusters/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a storeCluster approval request
 *     description: |
 *       Reject a pending storeCluster create/update/delete request.
 *       Requires `approval` permission on StoreCluster Management (`/admin/store-clusters`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreCluster approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreCluster approval request rejected successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  storeClusterController.rejectApproval
);

/**
 * @swagger
 * /store-clusters/active/list:
 *   get:
 *     summary: Get all active storeClusters
 *     description: |
 *       Retrieve active storeClusters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by cluster_name or cluster_id or store_name or pricing_group or menu_mapping or cluster_state
 *         - `sort_by` (string, optional): `id`, `cluster_name`, `cluster_id`, `store_name`, `pricing_group`, `menu_mapping`, `cluster_state`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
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
 *         description: Active storeClusters retrieved successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_CLUSTERS),
  decryptCustomQueryParams,
  validateRequest(listStoreClustersSchema),
  storeClusterController.findAllActive
);

/**
 * @swagger
 * /store-clusters/export/excel:
 *   get:
 *     summary: Export storeClusters to Excel
 *     description: |
 *       Export filtered storeCluster data as an Excel (.xlsx) file.
 *       Supports the same filters as the storeCluster list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by cluster_name or cluster_id or store_name or pricing_group or menu_mapping or cluster_state
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `cluster_name`, `cluster_id`, `store_name`, `pricing_group`, `menu_mapping`, `cluster_state`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - StoreClusters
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportStoreClustersSchema),
  storeClusterController.exportExcel
);

/**
 * @swagger
 * /store-clusters/import:
 *   get:
 *     summary: Download storeCluster import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk storeCluster import.
 *       Requires `import` permission on StoreCluster Management (`/admin/store-clusters`).
 *
 *       **Columns:** `cluster_name`, `cluster_id`, `store_name`, `pricing_group`, `menu_mapping`, `cluster_state`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - StoreClusters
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
 *     summary: Import storeClusters from CSV or Excel
 *     description: |
 *       Upsert storeClusters from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on StoreCluster Management (`/admin/store-clusters`).
 *       Maker-checker follows the existing storeCluster create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `cluster_name`, `cluster_id`, `store_name`, `pricing_group`, `menu_mapping`, `cluster_state`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - StoreClusters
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importStoreClusterTemplateSchema),
  storeClusterController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.IMPORT),
  upload.importFile('file'),
  storeClusterController.importFile
);


/**
 * @swagger
 * /store-clusters:
 *   get:
 *     summary: Get all storeClusters
 *     description: |
 *       Retrieve storeClusters with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by cluster_name or cluster_id or store_name or pricing_group or menu_mapping or cluster_state
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `cluster_name`, `cluster_id`, `store_name`, `pricing_group`, `menu_mapping`, `cluster_state`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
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
 *         description: StoreClusters retrieved successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_CLUSTERS),
  decryptCustomQueryParams,
  validateRequest(listStoreClustersSchema),
  storeClusterController.findAll
);


/**
 * @swagger
 * /store-clusters/{id}:
 *   get:
 *     summary: Get storeCluster by ID
 *     description: |
 *       Retrieve a storeCluster by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreCluster ID
 *     responses:
 *       200:
 *         description: StoreCluster retrieved successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STORE_CLUSTERS),
  validateRequest(getStoreClusterByIdSchema),
  storeClusterController.findById
);

/**
 * @swagger
 * /store-clusters:
 *   post:
 *     summary: Create a new storeCluster
 *     description: |
 *       Create a new storeCluster.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `cluster_name` (string, required): StoreCluster cluster name
 *         - `cluster_id` (string, required): StoreCluster cluster id
 *         - `store_name` (string, required): StoreCluster store name
 *         - `pricing_group` (string, required): StoreCluster pricing group
 *         - `menu_mapping` (string, required): StoreCluster menu mapping
 *         - `cluster_state` (string, required): StoreCluster cluster state
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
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
 *         description: StoreCluster created successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createStoreClusterSchema),
  storeClusterController.create
);

/**
 * @swagger
 * /store-clusters/{id}:
 *   put:
 *     summary: Update a storeCluster
 *     description: |
 *       Update an existing storeCluster.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `cluster_name` (string, optional): StoreCluster cluster name
 *         - `cluster_id` (string, optional): StoreCluster cluster id
 *         - `store_name` (string, optional): StoreCluster store name
 *         - `pricing_group` (string, optional): StoreCluster pricing group
 *         - `menu_mapping` (string, optional): StoreCluster menu mapping
 *         - `cluster_state` (string, optional): StoreCluster cluster state
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreCluster ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StoreCluster updated successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateStoreClusterSchema),
  storeClusterController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.STORE_CLUSTERS,
  updateStoreClusterStatusSchema,
  storeClusterController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /store-clusters/{id}:
 *   delete:
 *     summary: Delete a storeCluster (soft delete)
 *     description: |
 *       Soft delete a storeCluster by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StoreClusters
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StoreCluster ID
 *     responses:
 *       200:
 *         description: StoreCluster deleted successfully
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
  requirePermission(MenuRoute.STORE_CLUSTERS, PermissionAction.DELETE),
  validateRequest(deleteStoreClusterSchema),
  storeClusterController.delete
);

export default router;
