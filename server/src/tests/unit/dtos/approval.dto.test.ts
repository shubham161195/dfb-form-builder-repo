import {
  ApprovalAction,
  ApprovalRequestStatus,
  ApprovalStepStatus,
  ApproverType,
} from '@application/constants';
import { ApprovalRequestDTO, UserRowApprovalDTO } from '@application/dtos/approval.dto';
import type { ApprovalRequestWithRelations } from '@application/approval/approval-request.types';

function buildRequest(overrides: Partial<ApprovalRequestWithRelations> = {}): ApprovalRequestWithRelations {
  return {
    id: 1,
    requestNo: 'APR-2026-000001',
    entityType: 'USER',
    entityId: 10,
    action: ApprovalAction.UPDATE,
    status: ApprovalRequestStatus.APPROVED,
    currentLevel: 1,
    menuRoute: '/admin/users',
    makerId: 2,
    makerComment: 'Please update role',
    entityVersion: null,
    appliedAt: new Date('2026-07-08T10:00:00.000Z'),
    cancelledAt: null,
    createdAt: new Date('2026-07-08T09:00:00.000Z'),
    updatedAt: new Date('2026-07-08T10:00:00.000Z'),
    maker: { id: 2, name: 'Maker User', email: 'maker@example.com' },
    steps: [
      {
        id: 1,
        requestId: 1,
        level: 1,
        sequence: 1,
        approverType: ApproverType.MENU_PERMISSION,
        approverRef: '/admin/users',
        assignedUserId: null,
        actedByUserId: 5,
        status: ApprovalStepStatus.APPROVED,
        dueAt: null,
        actedAt: new Date('2026-07-08T10:00:00.000Z'),
        comment: 'Approved',
        actedBy: { id: 5, name: 'Approver User', email: 'approver@example.com' },
      },
    ],
    ...overrides,
  };
}

describe('ApprovalRequestDTO', () => {
  it('exposes requested_by and action_by for approved requests', () => {
    const dto = ApprovalRequestDTO.fromModel(buildRequest());

    expect(dto.requested_by).toEqual({
      user_id: 2,
      name: 'Maker User',
      email: 'maker@example.com',
      comment: 'Please update role',
      submitted_at: '08-07-26 14:30:00',
    });
    expect(dto.action_by).toEqual({
      user_id: 5,
      name: 'Approver User',
      email: 'approver@example.com',
      action: 'approved',
      acted_at: '08-07-26 15:30:00',
      comment: 'Approved',
    });
  });

  it('marks auto-approved requests when maker and approver are the same user', () => {
    const dto = ApprovalRequestDTO.fromModel(
      buildRequest({
        makerId: 2,
        maker: { id: 2, name: 'Maker User', email: 'maker@example.com' },
        steps: [
          {
            id: 1,
            requestId: 1,
            level: 1,
            sequence: 1,
            approverType: ApproverType.MENU_PERMISSION,
            approverRef: '/admin/users',
            assignedUserId: null,
            actedByUserId: 2,
            status: ApprovalStepStatus.APPROVED,
            dueAt: null,
            actedAt: new Date('2026-07-08T09:05:00.000Z'),
            comment: null,
            actedBy: { id: 2, name: 'Maker User', email: 'maker@example.com' },
          },
        ],
      })
    );

    expect(dto.action_by?.action).toBe('auto_approved');
    expect(dto.action_by?.user_id).toBe(2);
  });

  it('returns null action_by for pending requests', () => {
    const dto = ApprovalRequestDTO.fromModel(
      buildRequest({
        status: ApprovalRequestStatus.PENDING,
        appliedAt: null,
        steps: [
          {
            id: 1,
            requestId: 1,
            level: 1,
            sequence: 1,
            approverType: ApproverType.MENU_PERMISSION,
            approverRef: '/admin/users',
            assignedUserId: null,
            actedByUserId: null,
            status: ApprovalStepStatus.PENDING,
            dueAt: null,
            actedAt: null,
            comment: null,
          },
        ],
      })
    );

    expect(dto.action_by).toBeNull();
  });

  it('includes approval_steps when requested', () => {
    const dto = ApprovalRequestDTO.fromModel(buildRequest(), { includeSteps: true });

    expect(dto.approval_steps).toHaveLength(1);
    expect(dto.approval_steps?.[0].acted_by).toEqual({
      user_id: 5,
      name: 'Approver User',
      email: 'approver@example.com',
    });
  });
});

describe('UserRowApprovalDTO', () => {
  it('returns empty state when no approval request exists', () => {
    const dto = UserRowApprovalDTO.fromRequest(null);

    expect(dto.has_pending).toBe(false);
    expect(dto.has_rejected).toBe(false);
    expect(dto.rejection_reason).toBeUndefined();
  });

  it('flags pending requests without a rejection reason', () => {
    const dto = UserRowApprovalDTO.fromRequest(
      buildRequest({
        status: ApprovalRequestStatus.PENDING,
        appliedAt: null,
        steps: [
          {
            id: 1,
            requestId: 1,
            level: 1,
            sequence: 1,
            approverType: ApproverType.MENU_PERMISSION,
            approverRef: '/admin/users',
            assignedUserId: null,
            actedByUserId: null,
            status: ApprovalStepStatus.PENDING,
            dueAt: null,
            actedAt: null,
            comment: null,
          },
        ],
      })
    );

    expect(dto.has_pending).toBe(true);
    expect(dto.has_rejected).toBe(false);
    expect(dto.rejection_reason).toBeUndefined();
  });

  it('exposes rejection reason and action_by for rejected requests', () => {
    const dto = UserRowApprovalDTO.fromRequest(
      buildRequest({
        status: ApprovalRequestStatus.REJECTED,
        appliedAt: null,
        steps: [
          {
            id: 1,
            requestId: 1,
            level: 1,
            sequence: 1,
            approverType: ApproverType.MENU_PERMISSION,
            approverRef: '/admin/users',
            assignedUserId: null,
            actedByUserId: 5,
            status: ApprovalStepStatus.REJECTED,
            dueAt: null,
            actedAt: new Date('2026-07-08T10:00:00.000Z'),
            comment: 'Invalid role assignment',
            actedBy: { id: 5, name: 'Approver User', email: 'approver@example.com' },
          },
        ],
      })
    );

    expect(dto.has_pending).toBe(false);
    expect(dto.has_rejected).toBe(true);
    expect(dto.status).toBe(ApprovalRequestStatus.REJECTED);
    expect(dto.rejection_reason).toBe('Invalid role assignment');
    expect(dto.action_by?.action).toBe('rejected');
    expect(dto.action_by?.user_id).toBe(5);
  });
});
