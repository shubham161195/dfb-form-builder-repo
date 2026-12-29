'use strict';

import approvalController from '@controllers/approval.controller';
import { MenuRoute, PermissionAction } from '@application/constants';
import {
  approveApprovalRequestSchema,
  approvalRequestIdSchema,
  listApprovalRequestsSchema,
  rejectApprovalRequestSchema,
} from '@application/validations/approval.schema';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import {
  decryptCustomRequestBody,
  decryptCustomQueryParams,
  encryptCustomResponseBody,
} from '@middleware/encryptDecrypt.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { Router } from 'express';

const router = Router();

//router.use(encryptCustomResponseBody);

/**
 * @swagger
 * components:
 *   schemas:
 *     ApprovalRequest:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         requestNo:
 *           type: string
 *           example: APR-2026-000001
 *         entityType:
 *           type: string
 *           example: USER
 *         entityId:
 *           type: integer
 *           nullable: true
 *           example: 5
 *         action:
 *           type: string
 *           enum: [create, update, delete]
 *           example: create
 *         status:
 *           type: string
 *           enum: [draft, pending, approved, rejected, returned, cancelled]
 *           example: pending
 *         currentLevel:
 *           type: integer
 *           example: 1
 *         menuRoute:
 *           type: string
 *           example: /users
 *         makerId:
 *           type: integer
 *           example: 2
 *         makerName:
 *           type: string
 *           nullable: true
 *           example: John Doe
 *         makerEmail:
 *           type: string
 *           nullable: true
 *           example: john@example.com
 *         makerComment:
 *           type: string
 *           nullable: true
 *         entityVersion:
 *           type: string
 *           nullable: true
 *         appliedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *         proposedData:
 *           type: object
 *           description: Proposed entity data snapshot
 *         previousData:
 *           type: object
 *           nullable: true
 *           description: Previous entity data snapshot (update/delete)
 *         changedFields:
 *           type: array
 *           items:
 *             type: string
 *           description: List of changed field names
 *     ApprovalAuditLog:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: 665f1a2b3c4d5e6f7a8b9c0d
 *         eventType:
 *           type: string
 *           example: SUBMITTED
 *         actorId:
 *           type: integer
 *           nullable: true
 *           example: 2
 *         actorName:
 *           type: string
 *           nullable: true
 *           example: Jane Approver
 *         fromStatus:
 *           type: string
 *           nullable: true
 *           example: pending
 *         toStatus:
 *           type: string
 *           nullable: true
 *           example: approved
 *         metadata:
 *           type: object
 *           nullable: true
 *         createdAt:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /approval-requests:
 *   get:
 *     summary: List approval requests
 *     description: |
 *       Retrieve approval requests with optional filters. Requires view permission on Permissions menu.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `status` (string, optional): `draft`, `pending`, `approved`, `rejected`, `returned`, or `cancelled`
 *         - `menu_route` (string, optional): Filter by menu route (e.g. `/users`)
 *         - `page` (integer, optional): Page number (default 1)
 *         - `per_page` (integer, optional): Items per page (default 10)
 *         - `limit` (integer, optional): Legacy alias for `per_page`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Approvals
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
 *         description: Approval requests retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/',
  authenticate,
  attachPermissions(MenuRoute.PERMISSIONS),
  requirePermission(MenuRoute.PERMISSIONS, PermissionAction.VIEW),
  decryptCustomQueryParams,
  validateRequest(listApprovalRequestsSchema),
  approvalController.list
);

/**
 * @swagger
 * /approval-requests/mine:
 *   get:
 *     summary: List my approval requests
 *     description: |
 *       Retrieve approval requests submitted by the authenticated user.
 *
 *       **Query (encrypted):**
 *       - Send only `?request_data=<encrypted token>`.
 *       - Encrypt plain query object using `/custom-crypto/encrypt`. Example plain fields:
 *         - `status` (string, optional): `draft`, `pending`, `approved`, `rejected`, `returned`, or `cancelled`
 *         - `page` (integer, optional): Page number (default 1)
 *         - `per_page` (integer, optional): Items per page (default 10)
 *         - `limit` (integer, optional): Legacy alias for `per_page`
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Approvals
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
 *         description: My approval requests retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get(
  '/mine',
  authenticate,
  decryptCustomQueryParams,
  validateRequest(listApprovalRequestsSchema),
  approvalController.listMine
);

/**
 * @swagger
 * /approval-requests/{id}/history:
 *   get:
 *     summary: Get approval request audit history
 *     description: |
 *       Retrieve the audit trail for a specific approval request.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Approvals
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Approval request ID
 *     responses:
 *       200:
 *         description: Approval history retrieved successfully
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
router.get(
  '/:id/history',
  authenticate,
  requirePermission(MenuRoute.PERMISSIONS, PermissionAction.VIEW),
  validateRequest(approvalRequestIdSchema),
  approvalController.getHistory
);

/**
 * @swagger
 * /approval-requests/{id}:
 *   get:
 *     summary: Get approval request by ID
 *     description: |
 *       Retrieve details of a specific approval request including proposed/previous data.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Approvals
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Approval request ID
 *     responses:
 *       200:
 *         description: Approval request retrieved successfully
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
router.get(
  '/:id',
  authenticate,
  requirePermission(MenuRoute.PERMISSIONS, PermissionAction.VIEW),
  validateRequest(approvalRequestIdSchema),
  approvalController.getById
);

/**
 * @swagger
 * /approval-requests/{id}/approve:
 *   post:
 *     summary: Approve an approval request
 *     description: |
 *       Approve a pending request and apply the proposed changes. Requires approval permission on the request menu route. Maker cannot approve own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "comment": "Looks good, approved." }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Approvals
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Approval request ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Approval request approved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Insufficient permissions or cannot approve own request
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/:id/approve',
  authenticate,
  decryptCustomRequestBody,
  validateRequest(approveApprovalRequestSchema),
  approvalController.approve
);

/**
 * @swagger
 * /approval-requests/{id}/reject:
 *   post:
 *     summary: Reject an approval request
 *     description: |
 *       Reject a pending request. Requires approval permission on the request menu route. Maker cannot reject own request.
 *
 *       **Request body (encrypted):**
 *       - Send `{ "request_data": "<encrypted token>" }` only.
 *       - Encrypt `{ "reason": "Missing required branch assignment." }` using `/custom-crypto/encrypt`.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Approvals
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Approval request ID
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EncryptedRequestBody'
 *     responses:
 *       200:
 *         description: Approval request rejected successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Insufficient permissions or cannot reject own request
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/:id/reject',
  authenticate,
  decryptCustomRequestBody,
  validateRequest(rejectApprovalRequestSchema),
  approvalController.reject
);

/**
 * @swagger
 * /approval-requests/{id}/cancel:
 *   post:
 *     summary: Cancel an approval request
 *     description: |
 *       Cancel a pending request. Only the maker or super admin can cancel.
 *
 *       **Response (encrypted):**
 *       - Returns `{ "success", "message", "response_data" }`. Decrypt `response_data` with `/custom-crypto/decrypt`.
 *     tags:
 *       - Approvals
 *     security:
 *       - apiKey: []
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Approval request ID
 *     responses:
 *       200:
 *         description: Approval request cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EncryptedJsonResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Only the maker or super admin can cancel
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post(
  '/:id/cancel',
  authenticate,
  validateRequest(approvalRequestIdSchema),
  approvalController.cancel
);

export default router;
