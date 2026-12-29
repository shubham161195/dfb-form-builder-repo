'use strict';

import { logger } from '@config/logger';
import { AuthenticatedRequest } from '@interfaces/common.interface';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import { ApprovalAuditLogDTO, ApprovalRequestDTO } from '@application/dtos/approval.dto';
import { handleApprovalAwareError, toApprovalActor } from '@application/helpers/approval.helper';
import { buildPaginationMeta } from '@application/helpers/pagination.helper';
import { ApprovalRequestStatus } from '@application/constants';
import { Response } from 'express';

/**
 * Approval Controller
 * Handles HTTP requests for approval workflow operations
 */
class ApprovalController {
  /**
   * Method to list approval requests with optional status and menu route filters.
   *
   * @param req
   * @param res
   *
   * @returns paginated list of approval requests
   */
  async list(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { status, menu_route, page, per_page, limit } = req.query;
      const perPage = Number(per_page ?? limit ?? 10);
      const result = await approvalOrchestratorService.list({
        status: status as ApprovalRequestStatus | undefined,
        menuRoute: menu_route as string | undefined,
        page: Number(page ?? 1),
        limit: perPage,
      });

      res.sendSuccess(
        {
          data: ApprovalRequestDTO.fromModels(result.data),
          pagination: buildPaginationMeta(result.page, result.limit, result.total),
        },
        'Approval requests retrieved successfully'
      );
    } catch (error) {
      logger.error({ error }, 'Error listing approval requests');
      handleApprovalAwareError(error, res, 'Failed to retrieve approval requests');
    }
  }

  /**
   * Method to list approval requests submitted by the authenticated user.
   *
   * @param req
   * @param res
   *
   * @returns paginated list of the caller's approval requests
   */
  async listMine(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { status, page, per_page, limit } = req.query;
      const perPage = Number(per_page ?? limit ?? 10);
      const result = await approvalOrchestratorService.list({
        makerId: req.user?.userId,
        status: status as ApprovalRequestStatus | undefined,
        page: Number(page ?? 1),
        limit: perPage,
      });

      res.sendSuccess(
        {
          data: ApprovalRequestDTO.fromModels(result.data),
          pagination: buildPaginationMeta(result.page, result.limit, result.total),
        },
        'My approval requests retrieved successfully'
      );
    } catch (error) {
      logger.error({ error }, 'Error listing my approval requests');
      handleApprovalAwareError(error, res, 'Failed to retrieve approval requests');
    }
  }

  /**
   * Method to retrieve a single approval request by ID, including approval steps.
   *
   * @param req
   * @param res
   *
   * @returns the approval request with step details
   */
  async getById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await approvalOrchestratorService.getById(Number(req.params.id));
      res.sendSuccess(
        ApprovalRequestDTO.fromModel(request, { includeSteps: true }),
        'Approval request retrieved successfully'
      );
    } catch (error) {
      logger.error({ error }, 'Error getting approval request');
      handleApprovalAwareError(error, res, 'Failed to retrieve approval request');
    }
  }

  /**
   * Method to retrieve the audit history for an approval request.
   *
   * @param req
   * @param res
   *
   * @returns chronological audit log entries for the request
   */
  async getHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const logs = await approvalOrchestratorService.getHistory(Number(req.params.id));
      res.sendSuccess(
        logs.map((log) => new ApprovalAuditLogDTO(log)),
        'Approval history retrieved successfully'
      );
    } catch (error) {
      logger.error({ error }, 'Error getting approval history');
      handleApprovalAwareError(error, res, 'Failed to retrieve approval history');
    }
  }

  /**
   * Method to approve a pending approval request.
   *
   * @param req
   * @param res
   *
   * @returns the updated approval request after approval
   */
  async approve(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await approvalOrchestratorService.approve(
        Number(req.params.id),
        toApprovalActor(req),
        req.body.comment
      );
      res.sendSuccess(ApprovalRequestDTO.fromModel(request), 'Approval request approved successfully');
    } catch (error) {
      logger.error({ error }, 'Error approving request');
      handleApprovalAwareError(error, res, 'Failed to approve request');
    }
  }

  /**
   * Method to reject a pending approval request.
   *
   * @param req
   * @param res
   *
   * @returns the updated approval request after rejection
   */
  async reject(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await approvalOrchestratorService.reject(
        Number(req.params.id),
        toApprovalActor(req),
        req.body.reason
      );
      res.sendSuccess(ApprovalRequestDTO.fromModel(request), 'Approval request rejected successfully');
    } catch (error) {
      logger.error({ error }, 'Error rejecting request');
      handleApprovalAwareError(error, res, 'Failed to reject request');
    }
  }

  /**
   * Method to cancel a pending approval request by the maker or super admin.
   *
   * @param req
   * @param res
   *
   * @returns the updated approval request after cancellation
   */
  async cancel(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const request = await approvalOrchestratorService.cancel(
        Number(req.params.id),
        toApprovalActor(req)
      );
      res.sendSuccess(ApprovalRequestDTO.fromModel(request), 'Approval request cancelled successfully');
    } catch (error) {
      logger.error({ error }, 'Error cancelling request');
      handleApprovalAwareError(error, res, 'Failed to cancel request');
    }
  }
}

export default new ApprovalController();
