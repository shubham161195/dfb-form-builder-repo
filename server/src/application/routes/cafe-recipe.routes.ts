
import {
  createCafeRecipeSchema,
  updateCafeRecipeSchema,
  getCafeRecipeByIdSchema,
  deleteCafeRecipeSchema,
  listCafeRecipesSchema,
  exportCafeRecipesSchema,
  importCafeRecipeTemplateSchema,

} from '@application/validations/cafe-recipe.schema';
import { updateCafeRecipeStatusSchema } from '@application/validations/entity-status.schema';
import {
  approveEntityApprovalSchema,
  rejectEntityApprovalSchema,
} from '@application/validations/approval.schema';
import cafeRecipeController from '@controllers/cafe-recipe.controller';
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
 * /cafe-recipes/approvals/{requestId}/approve:
 *   post:
 *     summary: Approve a cafeRecipe approval request
 *     description: |
 *       Approve a pending cafeRecipe create/update/delete request and apply the changes.
 *       Requires `approval` permission on CafeRecipe Management (`/admin/cafe-recipes`).
 *       The maker cannot approve their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Approved" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: CafeRecipe approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: CafeRecipe approval request approved successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(approveEntityApprovalSchema),
  cafeRecipeController.approveApproval
);

/**
 * @swagger
 * /cafe-recipes/approvals/{requestId}/reject:
 *   post:
 *     summary: Reject a cafeRecipe approval request
 *     description: |
 *       Reject a pending cafeRecipe create/update/delete request.
 *       Requires `approval` permission on CafeRecipe Management (`/admin/cafe-recipes`).
 *       The maker cannot reject their own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Invalid invalid data" }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *         description: CafeRecipe approval request ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: CafeRecipe approval request rejected successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.APPROVAL),
  decryptCustomRequestBody,
  validateRequest(rejectEntityApprovalSchema),
  cafeRecipeController.rejectApproval
);

/**
 * @swagger
 * /cafe-recipes/active/list:
 *   get:
 *     summary: Get all active cafeRecipes
 *     description: |
 *       Retrieve active cafeRecipes with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by recipe_name or recipe_id or sku_name or details or preparation_steps or ingredient_name or unit or compliance_certificate or version_no
 *         - `sort_by` (string, optional): `id`, `recipe_name`, `recipe_id`, `sku_name`, `details`, `preparation_steps`, `ingredient_name`, `quantity`, `unit`, `compliance_certificate`, `version_no`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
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
 *         description: Active cafeRecipes retrieved successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.CAFE_RECIPES),
  decryptCustomQueryParams,
  validateRequest(listCafeRecipesSchema),
  cafeRecipeController.findAllActive
);

/**
 * @swagger
 * /cafe-recipes/export/excel:
 *   get:
 *     summary: Export cafeRecipes to Excel
 *     description: |
 *       Export filtered cafeRecipe data as an Excel (.xlsx) file.
 *       Supports the same filters as the cafeRecipe list API.
 *       Excel generation runs in a worker thread when available.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `search` (string, optional): Search by recipe_name or recipe_id or sku_name or details or preparation_steps or ingredient_name or unit or compliance_certificate or version_no
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `recipe_name`, `recipe_id`, `sku_name`, `details`, `preparation_steps`, `ingredient_name`, `quantity`, `unit`, `compliance_certificate`, `version_no`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response:** Excel file download (binary, not encrypted).
 *     tags:
 *       - CafeRecipes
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.EXPORT),
  decryptCustomQueryParams,
  validateRequest(exportCafeRecipesSchema),
  cafeRecipeController.exportExcel
);

/**
 * @swagger
 * /cafe-recipes/import:
 *   get:
 *     summary: Download cafeRecipe import template
 *     description: |
 *       Download a CSV or Excel template (header + sample row) for bulk cafeRecipe import.
 *       Requires `import` permission on CafeRecipe Management (`/admin/cafe-recipes`).
 *
 *       **Columns:** `recipe_name`, `recipe_id`, `sku_name`, `details`, `preparation_steps`, `ingredient_name`, `quantity`, `unit`, `compliance_certificate`, `version_no`, `status`
 *       **Upsert key:** none (create-only)
 *
 *       **Query:**
 *       - `format` (string, optional): `csv` (default) or `xlsx`
 *
 *       **Response:** Template file download (binary, not encrypted).
 *     tags:
 *       - CafeRecipes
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
 *     summary: Import cafeRecipes from CSV or Excel
 *     description: |
 *       Upsert cafeRecipes from a CSV or Excel (`.xlsx`) file. Valid rows are imported;
 *       invalid rows are reported without failing the whole file.
 *       Requires `import` permission on CafeRecipe Management (`/admin/cafe-recipes`).
 *       Maker-checker follows the existing cafeRecipe create/update approval policy.
 *
 *       **Limits:** max 5 MB, max 5000 data rows.
 *       **Upsert key:** none (create-only)
 *       **Columns:** `recipe_name`, `recipe_id`, `sku_name`, `details`, `preparation_steps`, `ingredient_name`, `quantity`, `unit`, `compliance_certificate`, `version_no`, `status`
 *
 *       **Request:** multipart/form-data with field `file`.
 *
 *       **Response:** Import summary with `total`, `created`, `updated`, `pending`,
 *       `failed`, and `errors` (`row`, `message`).
 *     tags:
 *       - CafeRecipes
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.IMPORT),
  decryptCustomQueryParams,
  validateRequest(importCafeRecipeTemplateSchema),
  cafeRecipeController.downloadImportTemplate
);

router.post(
  '/import',
  authenticate,
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.IMPORT),
  upload.importFile('file'),
  cafeRecipeController.importFile
);


/**
 * @swagger
 * /cafe-recipes:
 *   get:
 *     summary: Get all cafeRecipes
 *     description: |
 *       Retrieve cafeRecipes with pagination and filtering.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `page` (integer, optional): Page number (default 1)
 *         - `limit` (integer, optional): Items per page (default 10)
 *         - `search` (string, optional): Search by recipe_name or recipe_id or sku_name or details or preparation_steps or ingredient_name or unit or compliance_certificate or version_no
 *         - `status` (string, optional): `active` or `inactive`
 *         - `sort_by` (string, optional): `id`, `recipe_name`, `recipe_id`, `sku_name`, `details`, `preparation_steps`, `ingredient_name`, `quantity`, `unit`, `compliance_certificate`, `version_no`, `created_at`, `updated_at`
 *         - `sort_order` (string, optional): `ASC` or `DESC`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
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
 *         description: CafeRecipes retrieved successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.CAFE_RECIPES),
  decryptCustomQueryParams,
  validateRequest(listCafeRecipesSchema),
  cafeRecipeController.findAll
);


/**
 * @swagger
 * /cafe-recipes/{id}:
 *   get:
 *     summary: Get cafeRecipe by ID
 *     description: |
 *       Retrieve a cafeRecipe by its ID.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: CafeRecipe ID
 *     responses:
 *       200:
 *         description: CafeRecipe retrieved successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.VIEW),
  attachPermissions(MenuRoute.CAFE_RECIPES),
  validateRequest(getCafeRecipeByIdSchema),
  cafeRecipeController.findById
);

/**
 * @swagger
 * /cafe-recipes:
 *   post:
 *     summary: Create a new cafeRecipe
 *     description: |
 *       Create a new cafeRecipe.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `recipe_name` (string, required): CafeRecipe recipe name
 *         - `recipe_id` (string, required): CafeRecipe recipe id
 *         - `sku_name` (string, required): CafeRecipe sku name
 *         - `details` (string, required): CafeRecipe details
 *         - `preparation_steps` (string, required): CafeRecipe preparation steps
 *         - `ingredient_name` (string, required): CafeRecipe ingredient name
 *         - `quantity` (integer, required): CafeRecipe quantity
 *         - `unit` (string, required): CafeRecipe unit
 *         - `compliance_certificate` (string, required): CafeRecipe compliance certificate
 *         - `version_no` (string, required): CafeRecipe version no
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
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
 *         description: CafeRecipe created successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.ADD),
  decryptCustomRequestBody,
  validateRequest(createCafeRecipeSchema),
  cafeRecipeController.create
);

/**
 * @swagger
 * /cafe-recipes/{id}:
 *   put:
 *     summary: Update a cafeRecipe
 *     description: |
 *       Update an existing cafeRecipe.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt plain payload using `/custom-crypto/encrypt`. Example plain fields:
 *         - `recipe_name` (string, optional): CafeRecipe recipe name
 *         - `recipe_id` (string, optional): CafeRecipe recipe id
 *         - `sku_name` (string, optional): CafeRecipe sku name
 *         - `details` (string, optional): CafeRecipe details
 *         - `preparation_steps` (string, optional): CafeRecipe preparation steps
 *         - `ingredient_name` (string, optional): CafeRecipe ingredient name
 *         - `quantity` (integer, optional): CafeRecipe quantity
 *         - `unit` (string, optional): CafeRecipe unit
 *         - `compliance_certificate` (string, optional): CafeRecipe compliance certificate
 *         - `version_no` (string, optional): CafeRecipe version no
 *         - `status` (string, optional): `active` or `inactive`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: CafeRecipe ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: CafeRecipe updated successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.EDIT),
  decryptCustomRequestBody,
  validateRequest(updateCafeRecipeSchema),
  cafeRecipeController.update
);

registerEntityStatusRoutes(
  router,
  MenuRoute.CAFE_RECIPES,
  updateCafeRecipeStatusSchema,
  cafeRecipeController.updateStatus,
  [decryptCustomRequestBody]
);

/**
 * @swagger
 * /cafe-recipes/{id}:
 *   delete:
 *     summary: Delete a cafeRecipe (soft delete)
 *     description: |
 *       Soft delete a cafeRecipe by setting deleted_at.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - CafeRecipes
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: CafeRecipe ID
 *     responses:
 *       200:
 *         description: CafeRecipe deleted successfully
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
  requirePermission(MenuRoute.CAFE_RECIPES, PermissionAction.DELETE),
  validateRequest(deleteCafeRecipeSchema),
  cafeRecipeController.delete
);

export default router;
