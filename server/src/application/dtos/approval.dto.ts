import {
  ApprovalAction,
  ApprovalRequestStatus,
  ApprovalStepStatus,
} from '@application/constants';
import {
  enrichUserApprovalSnapshot,
  type UserApprovalLookupMaps,
} from '@application/helpers/approval.helper';
import { formatDate } from '@application/helpers/date.helper';
import type { ApprovalAuditLogRecord } from '@application/approval/approval-audit-log.types';
import type {
  ApprovalRequestWithRelations,
  ApprovalStepRecord,
} from '@application/approval/approval-request.types';

function formatDateOrNull(value: Date | number | string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const formatted = formatDate(value);
  return formatted === '' ? null : formatted;
}

/**
 * Approval Participant DTO
 */
export class ApprovalParticipantDTO {
  user_id: number;
  name: string | null;
  email: string | null;

  /**
   * Build a participant snapshot from user identity fields.
   *
   * @param userId
   * @param name
   * @param email
   */
  constructor(userId: number, name: string | null, email: string | null) {
    this.user_id = userId;
    this.name = name;
    this.email = email;
  }
}

/**
 * Approval Requested By DTO
 */
export class ApprovalRequestedByDTO extends ApprovalParticipantDTO {
  comment: string | null;
  submitted_at: string;

  /**
   * Build the maker snapshot for an approval request.
   *
   * @param userId
   * @param name
   * @param email
   * @param comment
   * @param submittedAt
   */
  constructor(
    userId: number,
    name: string | null,
    email: string | null,
    comment: string | null,
    submittedAt: Date | number | string
  ) {
    super(userId, name, email);
    this.comment = comment;
    this.submitted_at = formatDate(submittedAt);
  }
}

/**
 * Approval Action By DTO
 */
export class ApprovalActionByDTO extends ApprovalParticipantDTO {
  action: 'approved' | 'rejected' | 'auto_approved' | null;
  acted_at: string | null;
  comment: string | null;

  /**
   * Build the approver or rejector snapshot for an approval request.
   *
   * @param data
   */
  constructor(data: {
    userId: number;
    name: string | null;
    email: string | null;
    action: 'approved' | 'rejected' | 'auto_approved' | null;
    actedAt: Date | number | string | null;
    comment: string | null;
  }) {
    super(data.userId, data.name, data.email);
    this.action = data.action;
    this.acted_at = formatDateOrNull(data.actedAt);
    this.comment = data.comment;
  }
}

/**
 * Approval Step DTO
 */
export class ApprovalStepDTO {
  id: number;
  level: number;
  sequence: number;
  status: ApprovalStepStatus;
  approver_type: string;
  approver_ref: string;
  acted_by: ApprovalParticipantDTO | null;
  acted_at: string | null;
  comment: string | null;

  /**
   * Build an approval step response from a step record.
   *
   * @param step
   */
  constructor(step: ApprovalStepRecord) {
    this.id = step.id;
    this.level = step.level;
    this.sequence = step.sequence;
    this.status = step.status;
    this.approver_type = step.approverType;
    this.approver_ref = step.approverRef;
    this.acted_at = formatDateOrNull(step.actedAt);
    this.comment = step.comment;
    this.acted_by = step.actedByUserId
      ? new ApprovalParticipantDTO(
          step.actedByUserId,
          step.actedBy?.name ?? null,
          step.actedBy?.email ?? null
        )
      : null;
  }

  /**
   * Map approval step records to DTOs.
   *
   * @param steps
   */
  static fromModels(steps: ApprovalStepRecord[] = []): ApprovalStepDTO[] {
    return steps.map((step) => new ApprovalStepDTO(step));
  }
}

function resolveActionBy(
  request: ApprovalRequestWithRelations
): ApprovalActionByDTO | null {
  const actedStep = [...(request.steps ?? [])]
    .reverse()
    .find(
      (step) =>
        step.actedByUserId &&
        (step.status === ApprovalStepStatus.APPROVED ||
          step.status === ApprovalStepStatus.REJECTED)
    );

  if (!actedStep?.actedByUserId) {
    return null;
  }

  const isAutoApproved =
    request.status === ApprovalRequestStatus.APPROVED &&
    actedStep.status === ApprovalStepStatus.APPROVED &&
    actedStep.actedByUserId === request.makerId;

  return new ApprovalActionByDTO({
    userId: actedStep.actedByUserId,
    name: actedStep.actedBy?.name ?? null,
    email: actedStep.actedBy?.email ?? null,
    action: isAutoApproved
      ? 'auto_approved'
      : actedStep.status === ApprovalStepStatus.REJECTED
        ? 'rejected'
        : 'approved',
    actedAt: actedStep.actedAt,
    comment: actedStep.comment,
  });
}

/**
 * Approval Request DTO
 */
export class ApprovalRequestDTO {
  id: number;
  request_no: string;
  entity_type: string;
  entity_id: number | null;
  action: ApprovalAction;
  status: ApprovalRequestStatus;
  current_level: number;
  menu_route: string;
  /** @deprecated Use requested_by instead */
  maker_id: number;
  /** @deprecated Use requested_by instead */
  maker_name: string | null;
  /** @deprecated Use requested_by instead */
  maker_email: string | null;
  requested_by: ApprovalRequestedByDTO;
  action_by: ApprovalActionByDTO | null;
  maker_comment: string | null;
  entity_version: string | null;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
  proposed_data?: unknown;
  previous_data?: unknown;
  changed_fields?: unknown;
  approval_steps?: ApprovalStepDTO[];

  /**
   * Build an approval request response from a repository record.
   *
   * @param request
   * @param options
   */
  constructor(request: ApprovalRequestWithRelations, options?: { includeSteps?: boolean }) {
    this.id = request.id;
    this.request_no = request.requestNo;
    this.entity_type = request.entityType;
    this.entity_id = request.entityId;
    this.action = request.action;
    this.status = request.status;
    this.current_level = request.currentLevel;
    this.menu_route = request.menuRoute;
    this.maker_id = request.makerId;
    this.maker_name = request.maker?.name ?? null;
    this.maker_email = request.maker?.email ?? null;
    this.requested_by = new ApprovalRequestedByDTO(
      request.makerId,
      request.maker?.name ?? null,
      request.maker?.email ?? null,
      request.makerComment,
      request.createdAt
    );
    this.action_by = resolveActionBy(request);
    this.maker_comment = request.makerComment;
    this.entity_version = request.entityVersion?.toString() ?? null;
    this.applied_at = formatDateOrNull(request.appliedAt);
    this.created_at = formatDate(request.createdAt);
    this.updated_at = formatDate(request.updatedAt);
    this.proposed_data = request.changes?.proposedData;
    this.previous_data = request.changes?.previousData;
    this.changed_fields = request.changes?.changedFields;

    if (options?.includeSteps) {
      this.approval_steps = ApprovalStepDTO.fromModels(request.steps);
    }
  }

  /**
   * Map a single approval request record to a DTO.
   *
   * @param request
   * @param options
   */
  static fromModel(
    request: ApprovalRequestWithRelations,
    options?: { includeSteps?: boolean }
  ): ApprovalRequestDTO {
    return new ApprovalRequestDTO(request, options);
  }

  /**
   * Map approval request records to DTOs.
   *
   * @param requests
   */
  static fromModels(requests: ApprovalRequestWithRelations[]): ApprovalRequestDTO[] {
    return requests.map((request) => ApprovalRequestDTO.fromModel(request));
  }
}

/**
 * Approval Submit Response DTO
 */
export class ApprovalSubmitResponseDTO {
  approval_request_id: number;
  request_no: string;
  status: ApprovalRequestStatus;
  entity_type: string;
  entity_id?: number;
  auto_approved: boolean;

  /**
   * Build the API response for a submitted approval mutation.
   *
   * @param data
   */
  constructor(data: {
    approvalRequestId: number;
    requestNo: string;
    status: ApprovalRequestStatus | 'APPLIED';
    entityType: string;
    entityId?: number;
    autoApproved: boolean;
  }) {
    this.approval_request_id = data.approvalRequestId;
    this.request_no = data.requestNo;
    this.status = data.status as ApprovalRequestStatus;
    this.entity_type = data.entityType;
    this.entity_id = data.entityId;
    this.auto_approved = data.autoApproved;
  }
}

/**
 * Approval Audit Log DTO
 */
export class ApprovalAuditLogDTO {
  id: string;
  event_type: string;
  actor_id: number | null;
  actor_name: string | null;
  actor_email: string | null;
  from_status: string | null;
  to_status: string | null;
  metadata: unknown;
  created_at: string;

  /**
   * Build an approval audit log response from a repository record.
   *
   * @param log
   */
  constructor(log: ApprovalAuditLogRecord) {
    this.id = log.id;
    this.event_type = log.eventType;
    this.actor_id = log.actorId;
    this.actor_name = log.actor?.name ?? null;
    this.actor_email = log.actor?.email ?? null;
    this.from_status = log.fromStatus;
    this.to_status = log.toStatus;
    this.metadata = log.metadata;
    this.created_at = formatDate(log.createdAt);
  }
}

type PendingApprovalRowSource = ApprovalRequestWithRelations;

export type { PendingApprovalRowSource };

/**
 * User Row Approval DTO
 */
export class UserRowApprovalDTO {
  has_pending: boolean;
  has_rejected: boolean;
  request_id?: number;
  request_no?: string;
  action?: ApprovalAction;
  status?: ApprovalRequestStatus;
  rejection_reason?: string | null;
  action_by?: ApprovalActionByDTO | null;
  /** @deprecated Use requested_by instead */
  maker_id?: number;
  /** @deprecated Use requested_by instead */
  maker_name?: string | null;
  /** @deprecated Use requested_by instead */
  maker_email?: string | null;
  requested_by?: ApprovalRequestedByDTO;
  submitted_at?: string;
  changed_fields?: unknown;
  proposed_data?: unknown;
  previous_data?: unknown;

  /**
   * Build row-level approval metadata for an entity list or detail response.
   *
   * @param request
   * @param lookups
   */
  constructor(request?: PendingApprovalRowSource | null, lookups?: UserApprovalLookupMaps) {
    if (!request) {
      this.has_pending = false;
      this.has_rejected = false;
      return;
    }

    const isPending = request.status === ApprovalRequestStatus.PENDING;
    const isRejected = request.status === ApprovalRequestStatus.REJECTED;

    this.has_pending = isPending;
    this.has_rejected = isRejected;
    this.request_id = request.id;
    this.request_no = request.requestNo;
    this.action = request.action;
    this.status = request.status;
    this.maker_id = request.makerId;
    this.maker_name = request.maker?.name ?? null;
    this.maker_email = request.maker?.email ?? null;
    this.requested_by = new ApprovalRequestedByDTO(
      request.makerId,
      request.maker?.name ?? null,
      request.maker?.email ?? null,
      request.makerComment,
      request.createdAt
    );
    this.submitted_at = formatDate(request.createdAt);
    this.changed_fields = request.changes?.changedFields;
    this.proposed_data = lookups
      ? enrichUserApprovalSnapshot(request.changes?.proposedData, lookups)
      : request.changes?.proposedData;
    this.previous_data = lookups
      ? enrichUserApprovalSnapshot(request.changes?.previousData, lookups)
      : request.changes?.previousData;

    if (isRejected) {
      this.action_by = resolveActionBy(request);
      this.rejection_reason = this.action_by?.comment ?? null;
    }
  }

  /**
   * Map a pending approval request to row-level approval metadata.
   *
   * @param request
   * @param lookups
   */
  static fromRequest(
    request?: PendingApprovalRowSource | null,
    lookups?: UserApprovalLookupMaps
  ): UserRowApprovalDTO {
    return new UserRowApprovalDTO(request, lookups);
  }

  /**
   * Map the first pending approval request from a list to row-level metadata.
   *
   * @param requests
   * @param lookups
   */
  static fromRequests(
    requests: PendingApprovalRowSource[],
    lookups?: UserApprovalLookupMaps
  ): UserRowApprovalDTO {
    return new UserRowApprovalDTO(requests[0] ?? null, lookups);
  }
}

/**
 * Pending User Create Approval DTO
 */
export class PendingUserCreateApprovalDTO {
  request_id: number;
  request_no: string;
  action: ApprovalAction;
  status: ApprovalRequestStatus;
  /** @deprecated Use requested_by instead */
  maker_id: number;
  /** @deprecated Use requested_by instead */
  maker_name: string | null;
  /** @deprecated Use requested_by instead */
  maker_email: string | null;
  requested_by: ApprovalRequestedByDTO;
  submitted_at: string;
  proposed_data?: unknown;

  /**
   * Build a pending create approval row for list responses.
   *
   * @param request
   * @param lookups
   */
  constructor(request: PendingApprovalRowSource, lookups?: UserApprovalLookupMaps) {
    this.request_id = request.id;
    this.request_no = request.requestNo;
    this.action = request.action;
    this.status = request.status;
    this.maker_id = request.makerId;
    this.maker_name = request.maker?.name ?? null;
    this.maker_email = request.maker?.email ?? null;
    this.requested_by = new ApprovalRequestedByDTO(
      request.makerId,
      request.maker?.name ?? null,
      request.maker?.email ?? null,
      request.makerComment,
      request.createdAt
    );
    this.submitted_at = formatDate(request.createdAt);
    this.proposed_data = lookups
      ? enrichUserApprovalSnapshot(request.changes?.proposedData, lookups)
      : request.changes?.proposedData;
  }

  /**
   * Map pending create approval requests to DTOs.
   *
   * @param requests
   * @param lookups
   */
  static fromModels(
    requests: PendingApprovalRowSource[],
    lookups?: UserApprovalLookupMaps
  ): PendingUserCreateApprovalDTO[] {
    return requests.map((request) => new PendingUserCreateApprovalDTO(request, lookups));
  }
}