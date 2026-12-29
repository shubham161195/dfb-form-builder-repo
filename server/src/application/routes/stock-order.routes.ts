
import {
  createStockOrderSchema,
  updateStockOrderSchema,
  getStockOrderByIdSchema,
  deleteStockOrderSchema,
  listStockOrdersSchema,
  exportStockOrdersSchema,
  importStockOrderTemplateSchema,

} from '@application/validations/stock-order.schema';
import { updateStockOrderStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import stockOrderController from '@controllers/stock-order.controller';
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
 * /stock-orders/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a stockOrder approval request
 *     description: |
 *       Approve a pending stockOrder create/update/delete request and apply the changes.
 *       Requires `approval` permission on StockOrder Management (`/admin/stock-orders`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StockOrder approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StockOrder approval request approved successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  stockOrderController.approveApproval
);

/**
 * @swagger
 * /stock-orders/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a stockOrder approval request
 *     description: |
 *       Reject a pending stockOrder create/update/delete request.
 *       Requires `approval` permission on StockOrder Management (`/admin/stock-orders`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: StockOrder approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StockOrder approval request rejected successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  stockOrderController.rejectApproval
);

/**
 * @swagger
 * /stock-orders/active/list:
 *   get:
 *     summary: Get all active stockOrders
 *     description: |
 *       Retrieve active stockOrders with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by order_id or store_name or item_name or order_status or payment_method or expiry_date
 *         - `sort_by` (string, optional): `id`, `order_id`, `store_name`, `item_name`, `quantity`, `item_price`, `order_status`, `payment_method`, `reorder_level`, `expiry_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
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
 *         description: Active stockOrders retrieved successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STOCK_ORDERS),
  decryptCustomQueryParams,
  validateRequest(listStockOrdersSchema),
  stockOrderController.findAllActive
);

/**
 * @swagger
 * /stock-orders/export/excel:
 *   get:
 *     summary: Export stockOrders to Excel
 *     description: |
 *       Export filtered stockOrder data as an Excel (.xlsx) file.
 *       Supports the same filters as the stockOrder list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by order_id or store_name or item_name or order_status or payment_method or expiry_date
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `order_id`, `store_name`, `item_name`, `quantity`, `item_price`, `order_status`, `payment_method`, `reorder_level`, `expiry_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - StockOrders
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportStockOrdersSchema),
  stockOrderController.exportExcel
);

/**
 * @swagger
 * /stock-orders/import:
 *   get:
 *     summary: Download stockOrder import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk stockOrder import.
 *       Requires `import` permission on StockOrder Management (`/admin/stock-orders`).
 *
 *       **Columns:** `order_id`, `store_name`, `item_name`, `quantity`, `item_price`, `order_status`, `payment_method`, `reorder_level`, `expiry_date`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - StockOrders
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
 *     summary: Import stockOrders from CSV or Excel
 *     description: |
 *       Upsert stockOrders from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on StockOrder Management (`/admin/stock-orders`).
 *       Maker-checker follows the existing stockOrder create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `order_id`, `store_name`, `item_name`, `quantity`, `item_price`, `order_status`, `payment_method`, `reorder_level`, `expiry_date`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - StockOrders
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importStockOrderTemplateSchema),
  stockOrderController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.IMPORT),
  upload.importFile('file'),
  stockOrderController.importFile
);


/**
 * @swagger
 * /stock-orders:
 *   get:
 *     summary: Get all stockOrders
 *     description: |
 *       Retrieve stockOrders with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by order_id or store_name or item_name or order_status or payment_method or expiry_date
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `order_id`, `store_name`, `item_name`, `quantity`, `item_price`, `order_status`, `payment_method`, `reorder_level`, `expiry_date`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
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
 *         description: StockOrders retrieved successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STOCK_ORDERS),
  decryptCustomQueryParams,
  validateRequest(listStockOrdersSchema),
  stockOrderController.findAll
);


/**
 * @swagger
 * /stock-orders/{id}:
 *   get:
 *     summary: Get stockOrder by ID
 *     description: |
 *       Retrieve a stockOrder by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StockOrder ID
 *     responses:
 *       200:
 *         description: StockOrder retrieved successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.VIEW),
  attachPermissions(MenuRoute.STOCK_ORDERS),
  validateRequest(getStockOrderByIdSchema),
  stockOrderController.findById
);

/**
 * @swagger
 * /stock-orders:
 *   post:
 *     summary: Create a new stockOrder
 *     description: |
 *       Create a new stockOrder.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `order_id` (string, required): StockOrder order id
 *         - `store_name` (string, required): StockOrder store name
 *         - `item_name` (string, required): StockOrder item name
 *         - `quantity` (integer, required): StockOrder quantity
 *         - `item_price` (integer, required): StockOrder item price
 *         - `order_status` (string, required): StockOrder order status
 *         - `payment_method` (string, required): StockOrder payment method
 *         - `reorder_level` (integer, required): StockOrder reorder level
 *         - `expiry_date` (string, required): StockOrder expiry date
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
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
 *         description: StockOrder created successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createStockOrderSchema),
  stockOrderController.create
);

/**
 * @swagger
 * /stock-orders/{id}:
 *   put:
 *     summary: Update a stockOrder
 *     description: |
 *       Update an existing stockOrder.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `order_id` (string, optional): StockOrder order id
 *         - `store_name` (string, optional): StockOrder store name
 *         - `item_name` (string, optional): StockOrder item name
 *         - `quantity` (integer, optional): StockOrder quantity
 *         - `item_price` (integer, optional): StockOrder item price
 *         - `order_status` (string, optional): StockOrder order status
 *         - `payment_method` (string, optional): StockOrder payment method
 *         - `reorder_level` (integer, optional): StockOrder reorder level
 *         - `expiry_date` (string, optional): StockOrder expiry date
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StockOrder ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: StockOrder updated successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateStockOrderSchema),
  stockOrderController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.STOCK_ORDERS,
  updateStockOrderStatusSchema,
  stockOrderController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /stock-orders/{id}:
 *   delete:
 *     summary: Delete a stockOrder (soft delete)
 *     description: |
 *       Soft delete a stockOrder by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - StockOrders
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: StockOrder ID
 *     responses:
 *       200:
 *         description: StockOrder deleted successfully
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
  requirePermission(MenuRoute.STOCK_ORDERS, PermissionAction.DELETE),
  validateRequest(deleteStockOrderSchema),
  stockOrderController.delete
);

export default router;
