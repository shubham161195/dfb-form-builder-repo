import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import { AppError } from '@application/errors/AppError';
import { ApprovalError } from '@application/approval/approval.errors';
import type {
  ApprovalActor,
  ApprovalMutationResult,
  SubmitApprovalResult,
} from '@application/approval/approval.types';
import { ApprovalRequestDTO, ApprovalSubmitResponseDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { ApprovalRequestStatus, ApprovalAction } from '@application/constants';
import { logger } from '@config/logger';
import approvalRequestRepository from '@repositories/approval-request.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import cassandraService from '@helpers/cassandra.helper';

/**
 * Build an approval actor from the authenticated request user.
 *
 * @param req
 */
export function toApprovalActor(req: AuthenticatedRequest): ApprovalActor {
  return {
    userId: req.user!.userId,
    email: req.user!.email,
    role: req.user!.role,
  };
}

export interface UserApprovalLookupMaps {
  roleNames: Map<number, string>;
  branchNames: Map<number, string>;
}

/**
 * Collect role and branch IDs referenced in approval snapshot payloads.
 *
 * @param snapshots
 */
export function collectUserApprovalLookupIds(
  snapshots: Array<unknown | null | undefined>
): { roleIds: number[]; branchIds: number[] } {
  const roleIds = new Set<number>();
  const branchIds = new Set<number>();

  for (const snapshot of snapshots) {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      continue;
    }

    const record = snapshot as Record<string, unknown>;
    const roleId = record.role_id ?? record.roleId;
    if (typeof roleId === 'number') {
      roleIds.add(roleId);
    }
    const branchId = record.branch_id ?? record.branchId;
    if (typeof branchId === 'number') {
      branchIds.add(branchId);
    }
    const branchIdsRaw = record.branch_ids ?? record.branchIds;
    if (Array.isArray(branchIdsRaw)) {
      for (const id of branchIdsRaw) {
        if (typeof id === 'number') {
          branchIds.add(id);
        }
      }
    }
  }

  return {
    roleIds: Array.from(roleIds),
    branchIds: Array.from(branchIds),
  };
}

/**
 * Enrich a user approval snapshot with resolved role and branch names.
 *
 * @param snapshot
 * @param lookups
 */
export function enrichUserApprovalSnapshot(
  snapshot: unknown,
  lookups: UserApprovalLookupMaps
): unknown {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
    return snapshot;
  }

  const record = { ...(snapshot as Record<string, unknown>) };

  if (typeof record.role_id === 'number' || typeof record.roleId === 'number') {
    const roleId = (record.role_id ?? record.roleId) as number;
    record.role_name = lookups.roleNames.get(roleId) ?? null;
  }

  if (typeof record.branch_id === 'number' || typeof record.branchId === 'number') {
    const branchId = (record.branch_id ?? record.branchId) as number;
    record.branch_name = lookups.branchNames.get(branchId) ?? null;
  }

  return record;
}

/**
 * Map a submit-approval result to an applied or pending mutation result.
 *
 * @param result
 * @param loadApplied
 */
export async function mapSubmitResultToMutationResult<TApplied>(
  result: SubmitApprovalResult,
  loadApplied: (entityId: number) => Promise<TApplied>
): Promise<ApprovalMutationResult<TApplied>> {
  if (result.autoApproved) {
    const entityId = result.entityId;
    if (!entityId) {
      throw new ApprovalError('Auto-approved submission missing entityId', 500);
    }

    const data = await loadApplied(entityId);
    return {
      kind: 'applied',
      data,
      approvalRequestId: result.approvalRequestId,
      requestNo: result.requestNo,
    };
  }

  return {
    kind: 'pending',
    approvalRequestId: result.approvalRequestId!,
    requestNo: result.requestNo!,
    entityId: result.entityId,
  };
}

/**
 * Send the HTTP response for an approval-aware entity mutation.
 *
 * @param res
 * @param result
 * @param options
 */
export function sendApprovalMutationResponse<TApplied>(
  res: Response,
  result: ApprovalMutationResult<TApplied>,
  options: {
    entityType: string;
    entityId?: number;
    pendingMessage: string;
    onApplied: (data: TApplied) => void;
  }
): void {
  if (result.kind === 'pending') {
    res.sendAccepted(
      new ApprovalSubmitResponseDTO({
        approvalRequestId: result.approvalRequestId,
        requestNo: result.requestNo,
        status: ApprovalRequestStatus.PENDING,
        entityType: options.entityType,
        entityId: options.entityId ?? result.entityId,
        autoApproved: false,
      }),
      options.pendingMessage
    );
    return;
  }

  options.onApplied(result.data);
}

/**
 * Load and validate an approval request for a specific entity type.
 *
 * @param requestId
 * @param entityType
 * @param entityLabel
 */
export async function assertEntityApprovalRequest(
  requestId: number,
  entityType: string,
  entityLabel: string
) {
  if (!cassandraService.isCassandraEnabled()) {
    throw new ApprovalError(
      'Approval workflow is disabled. The SQLite store is not ready.',
      503
    );
  }
  const request = await approvalRequestRepository.findById(requestId);
  if (!request) {
    throw new ApprovalError('Approval request not found', 404);
  }
  if (request.entityType !== entityType) {
    throw new ApprovalError(`This approval request is not for a ${entityLabel}`, 400);
  }
  return request;
}

/**
 * Approve an entity-scoped approval request after validation.
 *
 * @param requestId
 * @param entityType
 * @param entityLabel
 * @param actor
 * @param comment
 */
export async function approveEntityApprovalRequest(
  requestId: number,
  entityType: string,
  entityLabel: string,
  actor: ApprovalActor,
  comment?: string
) {
  await assertEntityApprovalRequest(requestId, entityType, entityLabel);
  return approvalOrchestratorService.approve(requestId, actor, comment);
}

/**
 * Reject an entity-scoped approval request after validation.
 *
 * @param requestId
 * @param entityType
 * @param entityLabel
 * @param actor
 * @param reason
 */
export async function rejectEntityApprovalRequest(
  requestId: number,
  entityType: string,
  entityLabel: string,
  actor: ApprovalActor,
  reason?: string
) {
  await assertEntityApprovalRequest(requestId, entityType, entityLabel);
  return approvalOrchestratorService.reject(requestId, actor, reason);
}

interface EntityApprovalResponseOptions<TEntity> {
  findEntity?: (entityId: number) => Promise<TEntity | null>;
  toEntityDto?: (entity: TEntity) => unknown;
  successApproveMessage: string;
  successRejectMessage: string;
  failureApproveMessage: string;
  failureRejectMessage: string;
  errorApproveLog: string;
  errorRejectLog: string;
}

/**
 * Handle approve action for an entity-scoped approval request endpoint.
 *
 * @param req
 * @param res
 * @param approveRequest
 * @param options
 */
export async function handleEntityApprovalApprove<TEntity>(
  req: AuthenticatedRequest,
  res: Response,
  approveRequest: (requestId: number, actor: ApprovalActor, comment?: string) => ReturnType<
    typeof approvalOrchestratorService.approve
  >,
  options: EntityApprovalResponseOptions<TEntity>
): Promise<void> {
  try {
    const request = await approveRequest(
      Number(req.params.requestId),
      toApprovalActor(req),
      req.body.comment
    );

    if (request.entityId && options.findEntity && options.toEntityDto) {
      const entity = await options.findEntity(request.entityId);
      if (entity) {
        res.sendSuccess(options.toEntityDto(entity), options.successApproveMessage);
        return;
      }
    }

    res.sendSuccess(ApprovalRequestDTO.fromModel(request), options.successApproveMessage);
  } catch (error: unknown) {
    logger.error({ error }, options.errorApproveLog);
    handleApprovalAwareError(error, res, options.failureApproveMessage);
  }
}

/**
 * Handle reject action for an entity-scoped approval request endpoint.
 *
 * @param req
 * @param res
 * @param rejectRequest
 * @param options
 */
export async function handleEntityApprovalReject(
  req: AuthenticatedRequest,
  res: Response,
  rejectRequest: (requestId: number, actor: ApprovalActor, reason?: string) => ReturnType<
    typeof approvalOrchestratorService.reject
  >,
  options: Pick<
    EntityApprovalResponseOptions<unknown>,
    'successRejectMessage' | 'failureRejectMessage' | 'errorRejectLog'
  >
): Promise<void> {
  try {
    const request = await rejectRequest(
      Number(req.params.requestId),
      toApprovalActor(req),
      req.body.reason
    );
    res.sendSuccess(ApprovalRequestDTO.fromModel(request), options.successRejectMessage);
  } catch (error: unknown) {
    logger.error({ error }, options.errorRejectLog);
    handleApprovalAwareError(error, res, options.failureRejectMessage);
  }
}

/**
 * Extract a human-readable field list from a Prisma unique-constraint (P2002) error.
 */
function getUniqueConstraintFields(error: Prisma.PrismaClientKnownRequestError): string | null {
  const target = error.meta?.target;
  if (Array.isArray(target)) {
    return target.join(', ');
  }
  if (typeof target === 'string') {
    return target;
  }
  return null;
}

/**
 * Map approval and domain errors to the appropriate HTTP response.
 *
 * @param error
 * @param res
 * @param fallbackMessage
 */
export function handleApprovalAwareError(
  error: unknown,
  res: Response,
  fallbackMessage: string
): void {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    const fields = getUniqueConstraintFields(error);
    res.sendConflict(
      fields
        ? `A record with the same ${fields} already exists`
        : 'A record with the same unique value already exists'
    );
    return;
  }

  if (error instanceof AppError || error instanceof ApprovalError) {
    const err = error as AppError;
    if (err.statusCode === 400) {
      res.sendBadRequest(err.message);
      return;
    }
    if (err.statusCode === 403) {
      res.sendForbidden(err.message);
      return;
    }
    if (err.statusCode === 404) {
      res.sendNotFound(err.message);
      return;
    }
    if (err.statusCode === 409) {
      res.sendConflict(err.message);
      return;
    }
  }

  res.sendServerError(getErrorMessage(error) || fallbackMessage);
}

/**
 * Build a map of entity ID to the most relevant approval request for list views.
 *
 * @param pendingRequests
 * @param latestRequests
 */
export function buildApprovalByEntityId<T extends { entityId: number | null; status: string }>(
  pendingRequests: T[],
  latestRequests: T[]
): Map<number, T> {
  const map = new Map<number, T>();

  for (const request of latestRequests) {
    if (
      request.entityId != null &&
      request.status === ApprovalRequestStatus.REJECTED
    ) {
      map.set(request.entityId, request);
    }
  }

  for (const request of pendingRequests) {
    if (request.entityId != null) {
      map.set(request.entityId, request);
    }
  }

  return map;
}

/**
 * Build a map of entity ID to the first pending approval request.
 *
 * @param requests
 */
export function buildPendingByEntityId<T extends { entityId: number | null }>(
  requests: T[]
): Map<number, T> {
  const map = new Map<number, T>();
  for (const request of requests) {
    if (request.entityId == null || map.has(request.entityId)) {
      continue;
    }
    map.set(request.entityId, request);
  }
  return map;
}

/**
 * Load pending and rejected approval data for an entity list response.
 *
 * @param entityType
 * @param menuRoute
 * @param entityIds
 * @param includeApproval
 */
export async function loadEntityListApprovalData(
  entityType: string,
  menuRoute: string,
  entityIds: number[],
  includeApproval: boolean
): Promise<{
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}> {
  if (!includeApproval || !cassandraService.isCassandraEnabled()) {
    return { pendingByEntityId: new Map(), pendingCreates: [] };
  }

  const [pendingForEntities, latestForEntities, createRequests] = await Promise.all([
    approvalRequestRepository.findPendingByEntityIds(entityType, entityIds),
    approvalRequestRepository.findLatestByEntityIds(entityType, entityIds),
    approvalRequestRepository.findPendingCreates(entityType, menuRoute),
  ]);

  return {
    pendingByEntityId: buildApprovalByEntityId(pendingForEntities, latestForEntities),
    pendingCreates: createRequests,
  };
}

/**
 * Submit a create mutation through the approval workflow.
 *
 * @param input
 * @param loadApplied
 */
export async function submitEntityCreateApproval<T>(
  input: {
    entityType: string;
    menuRoute: string;
    actor: ApprovalActor;
    proposedData: Record<string, unknown>;
  },
  loadApplied: (entityId: number) => Promise<T>
): Promise<ApprovalMutationResult<T>> {
  const result = await approvalOrchestratorService.submit({
    entityType: input.entityType,
    action: ApprovalAction.CREATE,
    menuRoute: input.menuRoute,
    actor: input.actor,
    proposedData: input.proposedData,
  });
  return mapSubmitResultToMutationResult(result, loadApplied);
}

/**
 * Submit an update mutation through the approval workflow.
 *
 * @param input
 * @param loadApplied
 */
export async function submitEntityUpdateApproval<T>(
  input: {
    entityType: string;
    menuRoute: string;
    actor: ApprovalActor;
    entityId: number;
    entityVersion: bigint;
    previousData: Record<string, unknown>;
    proposedData: Record<string, unknown>;
  },
  loadApplied: (entityId: number) => Promise<T>
): Promise<ApprovalMutationResult<T>> {
  const result = await approvalOrchestratorService.submit({
    entityType: input.entityType,
    action: ApprovalAction.UPDATE,
    menuRoute: input.menuRoute,
    actor: input.actor,
    entityId: input.entityId,
    entityVersion: input.entityVersion,
    previousData: input.previousData,
    proposedData: input.proposedData,
  });
  return mapSubmitResultToMutationResult(result, loadApplied);
}

/**
 * Submit a delete mutation through the approval workflow.
 *
 * @param input
 * @param loadApplied
 */
export async function submitEntityDeleteApproval<T>(
  input: {
    entityType: string;
    menuRoute: string;
    actor: ApprovalActor;
    entityId: number;
    entityVersion: bigint;
    previousData: Record<string, unknown>;
  },
  loadApplied: (entityId: number) => Promise<T>
): Promise<ApprovalMutationResult<T>> {
  const result = await approvalOrchestratorService.submit({
    entityType: input.entityType,
    action: ApprovalAction.DELETE,
    menuRoute: input.menuRoute,
    actor: input.actor,
    entityId: input.entityId,
    entityVersion: input.entityVersion,
    previousData: input.previousData,
    proposedData: { id: input.entityId },
  });
  return mapSubmitResultToMutationResult(result, loadApplied);
}
