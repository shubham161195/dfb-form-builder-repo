import prisma from '../databases/prisma/prisma.client';
import { logger } from '@config/logger';
import { maskEmail } from '@application/utils/pii.util';
import {
  PermissionAction,
  ApprovalAuditEvent,
  ApprovalAction,
  ApprovalEntityType,
  ApprovalRequestStatus,
  ApprovalStepStatus,
  ApproverType,
} from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import type {
  ApprovalActor,
  ApprovalApplyContext,
  SubmitApprovalInput,
  SubmitApprovalResult,
} from '@application/approval/approval.types';
import approvalHandlerRegistry from '@application/approval/handlers/approval-handler.registry';
import entityPendingStorageRegistry from '@application/approval/pending/entity-pending-storage.registry';
import approvalPolicyRepository from '@repositories/approval-policy.repository';
import approvalRequestRepository from '@repositories/approval-request.repository';
import approvalAuditLogRepository from '@repositories/approval-audit-log.repository';
import cassandraService from '@helpers/cassandra.helper';
import { withTransaction } from '@helpers/db-transaction.helper';
import rbacService from '@services/rbac.service';
import { UserRole } from '@constants/user.constants';
import { Prisma } from '@prisma/client';
import appEvents from '@events/event-emitter';
import { AppEvent } from '@events/event-types';

import { config } from '@/config';

/**
 * Approval Orchestrator Service
 * Coordinates maker-checker submission, approval, rejection, and direct apply paths
 */
class ApprovalOrchestratorService {
  /**
   * Sources for a record's current optimistic-lock token, keyed by entity type.
   * Each returns the row's `updatedAt`, from which the version is derived. Any
   * entity type with an entry here is protected against concurrent modification;
   * callers already supply `entityVersion` for all of these.
   */
  private readonly versionSources: Record<
    string,
    (id: number) => Promise<{ updatedAt: number } | null>
  > = {
    [ApprovalEntityType.USER]: (id) =>
      prisma.userMaster.findUnique({ where: { id }, select: { updatedAt: true } }),
    [ApprovalEntityType.BRANCH]: (id) =>
      prisma.branchMaster.findUnique({ where: { id }, select: { updatedAt: true } }),
    [ApprovalEntityType.MENU]: (id) =>
      prisma.menu.findUnique({ where: { id }, select: { updatedAt: true } }),
    [ApprovalEntityType.ROLE]: (id) =>
      prisma.role.findUnique({ where: { id }, select: { updatedAt: true } }),
  };

  private isApprovalWorkflowEnabled(): boolean {
    return cassandraService.isCassandraEnabled();
  }

  /**
   * Whether the maker-checker workflow should intercept mutations.
   *
   * Operator intent (`APPROVAL_ENABLED`) takes precedence, so approvals are
   * never silently switched off by an infrastructure flag. When unset, it falls
   * back to whether the approval store (Cassandra) is enabled — the historical
   * behavior — but warns, because that path auto-applies without maker-checker.
   */
  private isApprovalActive(): boolean {
    const explicit = config.approval?.enabled;
    if (explicit !== undefined) {
      return explicit;
    }

    const active = cassandraService.isCassandraEnabled();
    if (!active) {
      logger.warn(
        'Approval workflow inactive: Cassandra is disabled and APPROVAL_ENABLED is unset, ' +
          'so mutations auto-apply WITHOUT maker-checker. Set APPROVAL_ENABLED=true to enforce ' +
          'approvals (requires Cassandra) or =false to acknowledge direct-apply.'
      );
    }
    return active;
  }

  /**
   * Guard the active-approval path: if approvals are required but their store is
   * unavailable, fail loud instead of silently applying the change directly.
   */
  private assertApprovalStoreReady(): void {
    if (!cassandraService.isCassandraEnabled()) {
      throw new ApprovalError(
        'Approval workflow is enabled but its SQLite store is unavailable. ' +
          'Check SQLITE_PATH or set APPROVAL_ENABLED=false.',
        503
      );
    }
  }

  /**
   * Method to submit an entity mutation through the approval workflow or apply it directly.
   *
   * @param input
   *
   * @returns pending or auto-approved submission result
   */
  async submit(input: SubmitApprovalInput): Promise<SubmitApprovalResult> {
    if (input.entityId) {
      await this.assertEntityVersion(input.entityType, input.entityId, input.entityVersion);
    }

    if (!this.isApprovalActive()) {
      logger.info(
        { entityType: input.entityType, action: input.action },
        'Approval workflow inactive — applying change directly'
      );
      return this.applyDirectApproval(input);
    }

    // Approvals are active: never silently bypass a required governance control.
    this.assertApprovalStoreReady();

    const policy = await approvalPolicyRepository.findByEntityAndAction(
      input.entityType,
      input.action
    );

    const requiresApproval = policy?.requiresApproval ?? true;
    const autoApproveIfMakerHasPermission = policy?.autoApproveIfMakerHasPermission ?? true;
    const makerCanApprove = await this.canActorApprove(input.actor, input.menuRoute);

    if (input.entityId) {
      await this.assertNoConflictingPending(input.entityType, input.entityId, input.action);
    }

    if (input.action === ApprovalAction.CREATE) {
      const email = String(input.proposedData.email ?? '').toLowerCase();
      if (email) {
        const pending = await approvalRequestRepository.findPendingCreateByEmail(
          input.entityType,
          email
        );
        if (pending) {
          throw new ApprovalError(`A pending approval request already exists for email ${email}`);
        }
      }
    }

    const shouldAutoApprove =
      !requiresApproval || (autoApproveIfMakerHasPermission && makerCanApprove);

    if (shouldAutoApprove) {
      return this.autoApprove(input);
    }

    return this.createPendingRequest(input, policy);
  }

  /**
   * Method to approve a pending approval request and apply the proposed change.
   *
   * @param requestId
   * @param actor
   * @param comment
   *
   * @returns the updated approval request after approval
   */
  async approve(requestId: number, actor: ApprovalActor, comment?: string) {
    this.assertApprovalWorkflowEnabled();
    const request = await approvalRequestRepository.lockById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    if (request.status !== ApprovalRequestStatus.PENDING) {
      throw new ApprovalError(`Cannot approve request in status ${request.status}`);
    }

    const currentStep = request.steps?.find(
      (step) => step.level === request.currentLevel && step.status === ApprovalStepStatus.PENDING
    );
    if (!currentStep) {
      throw new ApprovalError('No pending approval step found for this request');
    }

    await this.assertActorCanApproveStep(actor, request.menuRoute);

    if (request.makerId === actor.userId) {
      throw new ApprovalError('You cannot approve your own request');
    }

    await approvalRequestRepository.approveCurrentStep(
      request.id,
      currentStep.id,
      actor.userId,
      comment
    );

    await approvalAuditLogRepository.create({
      requestId: request.id,
      eventType: ApprovalAuditEvent.STEP_APPROVED,
      actorId: actor.userId,
      fromStatus: request.status,
      toStatus: ApprovalRequestStatus.APPROVED,
      metadata: { level: currentStep.level, comment },
    });

    const handler = approvalHandlerRegistry.get(request.entityType);
    const proposedData = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const previousData = (request.changes?.previousData ?? null) as Record<string, unknown> | null;

    const applyCtx: ApprovalApplyContext = {
      requestId: request.id,
      entityId: request.entityId,
      proposedData,
      previousData,
      makerId: request.makerId,
      actorId: actor.userId,
    };

    const entityId = await withTransaction(
      {
        module: 'approval',
        action: `APPROVAL_APPLY_${request.action}`,
        actorId: actor.userId,
        entityType: request.entityType,
        entityId: request.entityId,
        data: {
          requestId: request.id,
          requestNo: request.requestNo,
          action: request.action,
        },
      },
      async (tx) => this.applyHandlerAction(handler, request.action, applyCtx, tx)
    );

    const updated = await approvalRequestRepository.markApproved(request.id, entityId);

    await approvalAuditLogRepository.create({
      requestId: request.id,
      eventType: ApprovalAuditEvent.APPLIED,
      actorId: actor.userId,
      fromStatus: ApprovalRequestStatus.PENDING,
      toStatus: ApprovalRequestStatus.APPROVED,
      metadata: { entityId },
    });

    appEvents.emit(AppEvent.APPROVAL_APPROVED, {
      timestamp: new Date(),
      approvalRequestId: request.id,
      entityType: request.entityType,
      entityId,
      makerId: request.makerId,
      actorId: actor.userId,
    });

    logger.info(`Approval request ${request.requestNo} approved by ${maskEmail(actor.email)}`);
    return updated;
  }

  /**
   * Method to reject a pending approval request and roll back staged entity state.
   *
   * @param requestId
   * @param actor
   * @param reason
   *
   * @returns the updated approval request after rejection
   */
  async reject(requestId: number, actor: ApprovalActor, reason?: string) {
    this.assertApprovalWorkflowEnabled();
    const request = await approvalRequestRepository.lockById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    if (request.status !== ApprovalRequestStatus.PENDING) {
      throw new ApprovalError(`Cannot reject request in status ${request.status}`);
    }

    const currentStep = request.steps?.find(
      (step) => step.level === request.currentLevel && step.status === ApprovalStepStatus.PENDING
    );
    if (!currentStep) {
      throw new ApprovalError('No pending approval step found for this request');
    }

    await this.assertActorCanApproveStep(actor, request.menuRoute);

    if (request.makerId === actor.userId) {
      throw new ApprovalError('You cannot reject your own request');
    }

    await approvalRequestRepository.rejectCurrentStep(
      request.id,
      currentStep.id,
      actor.userId,
      reason
    );
    const updated = await approvalRequestRepository.markRejected(request.id);

    await approvalAuditLogRepository.create({
      requestId: request.id,
      eventType: ApprovalAuditEvent.REJECTED,
      actorId: actor.userId,
      fromStatus: ApprovalRequestStatus.PENDING,
      toStatus: ApprovalRequestStatus.REJECTED,
      metadata: { reason },
    });

    await this.rollbackEntityPendingStorage(request.entityType, request.entityId, request.action);

    appEvents.emit(AppEvent.APPROVAL_REJECTED, {
      timestamp: new Date(),
      approvalRequestId: request.id,
      entityType: request.entityType,
      entityId: request.entityId ?? undefined,
      makerId: request.makerId,
      actorId: actor.userId,
      reason,
    });

    logger.info(`Approval request ${request.requestNo} rejected by ${maskEmail(actor.email)}`);
    return updated;
  }

  /**
   * Method to cancel a pending approval request by the maker or super admin.
   *
   * @param requestId
   * @param actor
   *
   * @returns the updated approval request after cancellation
   */
  async cancel(requestId: number, actor: ApprovalActor) {
    this.assertApprovalWorkflowEnabled();
    const request = await approvalRequestRepository.lockById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    if (request.status !== ApprovalRequestStatus.PENDING) {
      throw new ApprovalError(`Cannot cancel request in status ${request.status}`);
    }
    if (request.makerId !== actor.userId && (actor.role as UserRole) !== UserRole.SUPER_ADMIN) {
      throw new ApprovalError('Only the maker or super admin can cancel this request', 403);
    }

    const updated = await approvalRequestRepository.markCancelled(request.id);
    await approvalAuditLogRepository.create({
      requestId: request.id,
      eventType: ApprovalAuditEvent.CANCELLED,
      actorId: actor.userId,
      fromStatus: ApprovalRequestStatus.PENDING,
      toStatus: ApprovalRequestStatus.CANCELLED,
    });
    await this.rollbackEntityPendingStorage(request.entityType, request.entityId, request.action);
    return updated;
  }

  /**
   * Method to retrieve an approval request by ID.
   *
   * @param id
   *
   * @returns the approval request with related maker and step data
   */
  async getById(id: number) {
    this.assertApprovalWorkflowEnabled();
    const request = await approvalRequestRepository.findById(id);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    return request;
  }

  /**
   * Method to list approval requests with optional filters and pagination.
   *
   * @param filters
   *
   * @returns paginated approval request list
   */
  async list(filters: {
    status?: ApprovalRequestStatus;
    makerId?: number;
    menuRoute?: string;
    page?: number;
    limit?: number;
  }) {
    if (!this.isApprovalWorkflowEnabled()) {
      return { data: [], total: 0, page: filters.page ?? 1, limit: filters.limit ?? 10, pages: 0 };
    }
    return approvalRequestRepository.list(filters);
  }

  /**
   * Method to retrieve audit history for an approval request.
   *
   * @param requestId
   *
   * @returns chronological audit log entries
   */
  async getHistory(requestId: number) {
    this.assertApprovalWorkflowEnabled();
    await this.getById(requestId);
    return approvalAuditLogRepository.findByRequestId(requestId);
  }

  /**
   * Method to retrieve the pending update approval for an entity, if any.
   *
   * @param entityType
   * @param entityId
   *
   * @returns the conflicting pending request or null
   */
  async getPendingForEntity(entityType: string, entityId: number) {
    if (!this.isApprovalWorkflowEnabled()) {
      return null;
    }
    return approvalRequestRepository.findPendingConflict(
      entityType,
      entityId,
      ApprovalAction.UPDATE
    );
  }

  private assertApprovalWorkflowEnabled(): void {
    if (!this.isApprovalWorkflowEnabled()) {
      throw new ApprovalError(
        'Approval workflow is disabled. The SQLite store is not ready.',
        503
      );
    }
  }

  private async applyDirectApproval(input: SubmitApprovalInput): Promise<SubmitApprovalResult> {
    const entityId = await this.applyEntityChange(input);

    return {
      status: ApprovalRequestStatus.APPROVED,
      entityId: entityId!,
      autoApproved: true,
    };
  }

  private async applyEntityChange(input: SubmitApprovalInput): Promise<number> {
    const handler = approvalHandlerRegistry.get(input.entityType);
    const applyCtx: ApprovalApplyContext = {
      requestId: 0,
      entityId: input.entityId,
      proposedData: input.proposedData,
      previousData: input.previousData ?? null,
      makerId: input.actor.userId,
      actorId: input.actor.userId,
    };

    return withTransaction(
      {
        module: 'approval',
        action: `APPROVAL_APPLY_${input.action}`,
        actorId: input.actor.userId,
        entityType: input.entityType,
        entityId: input.entityId,
        data: { action: input.action, menuRoute: input.menuRoute },
      },
      async (tx) => this.applyHandlerAction(handler, input.action, applyCtx, tx)
    );
  }

  private async autoApprove(input: SubmitApprovalInput): Promise<SubmitApprovalResult> {
    const requestNo = await approvalRequestRepository.getNextRequestNo();
    const entityId = await this.applyEntityChange(input);
    const request = await approvalRequestRepository.createApprovedRequest({
      requestNo,
      entityType: input.entityType,
      entityId: entityId!,
      action: input.action,
      menuRoute: input.menuRoute,
      makerId: input.actor.userId,
      proposedData: input.proposedData as Prisma.InputJsonValue,
      previousData: (input.previousData ?? undefined) as Prisma.InputJsonValue | undefined,
    });

    await approvalAuditLogRepository.create({
      requestId: request.id,
      eventType: ApprovalAuditEvent.AUTO_APPROVED,
      actorId: input.actor.userId,
      toStatus: ApprovalRequestStatus.APPROVED,
      metadata: { entityId },
    });

    return {
      status: ApprovalRequestStatus.APPROVED,
      approvalRequestId: request.id,
      requestNo: request.requestNo,
      entityId: entityId!,
      autoApproved: true,
    };
  }

  private async createPendingRequest(
    input: SubmitApprovalInput,
    policy: Awaited<ReturnType<typeof approvalPolicyRepository.findByEntityAndAction>>
  ): Promise<SubmitApprovalResult> {
    const requestNo = await approvalRequestRepository.getNextRequestNo();
    const changedFields = this.extractChangedFields(input.previousData, input.proposedData);
    const pendingStorage = entityPendingStorageRegistry.getOptional(input.entityType);

    let entityId = input.entityId;
    let stagedEntityId: number | undefined;

    if (pendingStorage && input.action === ApprovalAction.CREATE) {
      stagedEntityId = await pendingStorage.stageCreate(input.proposedData);
      entityId = stagedEntityId;
    }

    try {
      const request = await approvalRequestRepository.createPendingRequest({
        requestNo,
        entityType: input.entityType,
        entityId,
        action: input.action,
        menuRoute: input.menuRoute,
        makerId: input.actor.userId,
        makerComment: input.makerComment,
        entityVersion: input.entityVersion,
        previousData: (input.previousData ?? undefined) as Prisma.InputJsonValue | undefined,
        proposedData: input.proposedData as Prisma.InputJsonValue,
        changedFields: changedFields as Prisma.InputJsonValue,
        approverType: policy?.approverType ?? ApproverType.MENU_PERMISSION,
        approverRef: policy?.approverRef ?? input.menuRoute,
      });

      if (pendingStorage && entityId) {
        if (input.action === ApprovalAction.CREATE) {
          await pendingStorage.linkPendingRequest(entityId, request.id);
        } else if (input.action === ApprovalAction.UPDATE) {
          await pendingStorage.stageUpdate(
            entityId,
            input.previousData,
            input.proposedData,
            request.id
          );
        } else if (input.action === ApprovalAction.DELETE) {
          await pendingStorage.stageDelete(entityId, input.previousData, request.id);
        }
      }

      await approvalAuditLogRepository.create({
        requestId: request.id,
        eventType: ApprovalAuditEvent.SUBMITTED,
        actorId: input.actor.userId,
        toStatus: ApprovalRequestStatus.PENDING,
        metadata: { action: input.action, entityId },
      });

      appEvents.emit(AppEvent.APPROVAL_SUBMITTED, {
        timestamp: new Date(),
        approvalRequestId: request.id,
        requestNo: request.requestNo,
        entityType: input.entityType,
        entityId,
        makerId: input.actor.userId,
        menuRoute: input.menuRoute,
      });

      return {
        status: ApprovalRequestStatus.PENDING,
        approvalRequestId: request.id,
        requestNo: request.requestNo,
        entityId,
        autoApproved: false,
      };
    } catch (error) {
      if (pendingStorage && stagedEntityId) {
        await pendingStorage.rollbackPending(stagedEntityId, ApprovalAction.CREATE);
      }
      throw error;
    }
  }

  private async rollbackEntityPendingStorage(
    entityType: string,
    entityId: number | null | undefined,
    action: ApprovalAction
  ): Promise<void> {
    if (!entityId) {
      return;
    }

    const pendingStorage = entityPendingStorageRegistry.getOptional(entityType);
    if (!pendingStorage) {
      return;
    }

    await pendingStorage.rollbackPending(entityId, action);
  }

  private async canActorApprove(actor: ApprovalActor, menuRoute: string): Promise<boolean> {
    if (!actor.role) {
      return false;
    }
    if ((actor.role as UserRole) === UserRole.SUPER_ADMIN) {
      return true;
    }
    return rbacService.hasPermission(actor.role, menuRoute, PermissionAction.APPROVAL);
  }

  private async assertActorCanApproveStep(actor: ApprovalActor, menuRoute: string): Promise<void> {
    const allowed = await this.canActorApprove(actor, menuRoute);
    if (!allowed) {
      throw new ApprovalError('Insufficient permissions to act on this approval request', 403);
    }
  }

  private async assertNoConflictingPending(
    entityType: string,
    entityId: number,
    action: ApprovalAction
  ): Promise<void> {
    const existing = await approvalRequestRepository.findPendingConflict(
      entityType,
      entityId,
      action
    );
    if (existing) {
      throw new ApprovalError(
        `A pending ${action.toLowerCase()} approval request already exists for this record`
      );
    }
  }

  private async assertEntityVersion(
    entityType: string,
    entityId: number,
    entityVersion?: bigint
  ): Promise<void> {
    if (entityVersion === undefined) {
      return;
    }

    const loadVersion = this.versionSources[entityType];
    if (!loadVersion) {
      // No known version source for this entity type — nothing to check.
      return;
    }

    const record = await loadVersion(entityId);
    if (!record) {
      throw new ApprovalError('Target record not found', 404);
    }

    const currentVersion = BigInt(record.updatedAt);
    if (currentVersion !== entityVersion) {
      throw new ApprovalError(
        'Record was modified by another user. Refresh and submit again.',
        409
      );
    }
  }

  private async applyHandlerAction(
    handler: ReturnType<typeof approvalHandlerRegistry.get>,
    action: ApprovalAction,
    ctx: ApprovalApplyContext,
    tx: Prisma.TransactionClient
  ): Promise<number> {
    if (action === ApprovalAction.CREATE) {
      return handler.applyCreate(ctx, tx);
    }
    if (action === ApprovalAction.UPDATE) {
      return handler.applyUpdate(ctx, tx);
    }
    return handler.applyDelete(ctx, tx);
  }

  private extractChangedFields(
    previousData?: Record<string, unknown> | null,
    proposedData?: Record<string, unknown>
  ) {
    if (!previousData || !proposedData) {
      return Object.keys(proposedData ?? {});
    }

    return Object.keys(proposedData).filter((key) => {
      return JSON.stringify(previousData[key]) !== JSON.stringify(proposedData[key]);
    });
  }
}

export default new ApprovalOrchestratorService();
