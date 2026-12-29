/**
 * Unit tests for the approval orchestrator — the most critical/complex service.
 * Focus areas:
 *  - approval enablement routing (APPROVAL_ENABLED vs Cassandra availability)
 *  - fail-loud when approvals are required but the store is unavailable
 *  - GENERIC optimistic locking (all entity types, not just USER)
 *  - auto-approve vs pending-request decision
 *  - approve / cancel guards (self-approval, permissions)
 */

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn(), flush: jest.fn() },
}));
jest.mock('@application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    userMaster: { findUnique: jest.fn() },
    branchMaster: { findUnique: jest.fn() },
    menu: { findUnique: jest.fn() },
    role: { findUnique: jest.fn() },
  },
}));
jest.mock('@helpers/db-transaction.helper', () => ({
  withTransaction: jest.fn((_meta: unknown, fn: (tx: unknown) => unknown) => fn({})),
}));
jest.mock('@application/approval/handlers/approval-handler.registry', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));
jest.mock('@application/approval/pending/entity-pending-storage.registry', () => ({
  __esModule: true,
  default: { getOptional: jest.fn(() => undefined) },
}));
jest.mock('@repositories/approval-policy.repository', () => ({
  __esModule: true,
  default: { findByEntityAndAction: jest.fn() },
}));
jest.mock('@repositories/approval-request.repository', () => ({
  __esModule: true,
  default: {
    findPendingConflict: jest.fn(),
    findPendingCreateByEmail: jest.fn(),
    getNextRequestNo: jest.fn(),
    createApprovedRequest: jest.fn(),
    createPendingRequest: jest.fn(),
    lockById: jest.fn(),
    approveCurrentStep: jest.fn(),
    markApproved: jest.fn(),
    rejectCurrentStep: jest.fn(),
    markRejected: jest.fn(),
    markCancelled: jest.fn(),
    findById: jest.fn(),
  },
}));
jest.mock('@repositories/approval-audit-log.repository', () => ({
  __esModule: true,
  default: { create: jest.fn() },
}));
jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: { isCassandraEnabled: jest.fn(() => true) },
}));
jest.mock('@services/rbac.service', () => ({
  __esModule: true,
  default: { hasPermission: jest.fn() },
}));
jest.mock('@events/event-emitter', () => ({ __esModule: true, default: { emit: jest.fn() } }));
jest.mock('@/config', () => ({ config: { approval: {} } }));

import orchestrator from '@services/approval-orchestrator.service';
import prisma from '@application/databases/prisma/prisma.client';
import approvalHandlerRegistry from '@application/approval/handlers/approval-handler.registry';
import approvalPolicyRepository from '@repositories/approval-policy.repository';
import approvalRequestRepository from '@repositories/approval-request.repository';
import cassandraService from '@helpers/cassandra.helper';
import { withTransaction } from '@helpers/db-transaction.helper';
import rbacService from '@services/rbac.service';
import { config } from '@/config';
import {
  ApprovalAction,
  ApprovalEntityType,
  ApprovalRequestStatus,
  ApprovalStepStatus,
} from '@application/constants';
import { UserRole } from '@constants/user.constants';

// Typed handles to the mocked functions.
/* eslint-disable @typescript-eslint/no-explicit-any */
const prismaMock = prisma as any;
const withTransactionMock = withTransaction as jest.MockedFunction<typeof withTransaction>;
const registry = approvalHandlerRegistry as any;
const policyRepo = approvalPolicyRepository as any;
const requestRepo = approvalRequestRepository as any;
const cassandra = cassandraService as any;
const rbac = rbacService as any;
const cfg = config as any;
/* eslint-enable @typescript-eslint/no-explicit-any */

const actor = { userId: 1, email: 'maker@example.com', role: 'Manager' };
const baseInput = {
  menuRoute: '/admin/users',
  actor,
  proposedData: { name: 'X' },
};

const setHandler = (entityId = 100) => {
  registry.get.mockReturnValue({
    entityType: ApprovalEntityType.USER,
    applyCreate: jest.fn().mockResolvedValue(entityId),
    applyUpdate: jest.fn().mockResolvedValue(entityId),
    applyDelete: jest.fn().mockResolvedValue(entityId),
  });
};

beforeEach(() => {
  cfg.approval = { enabled: true };
  cassandra.isCassandraEnabled.mockReturnValue(true);
  withTransactionMock.mockImplementation((_meta, fn) => fn({} as never));
  requestRepo.getNextRequestNo.mockResolvedValue('REQ-1');
  requestRepo.findPendingConflict.mockResolvedValue(null);
  requestRepo.findPendingCreateByEmail.mockResolvedValue(null);
  requestRepo.createApprovedRequest.mockResolvedValue({ id: 10, requestNo: 'REQ-1' });
  requestRepo.createPendingRequest.mockResolvedValue({ id: 11, requestNo: 'REQ-2' });
  rbac.hasPermission.mockResolvedValue(false);
  setHandler(100);
});

describe('ApprovalOrchestrator — enablement routing', () => {
  it('applies directly when APPROVAL_ENABLED=false, regardless of Cassandra', async () => {
    cfg.approval = { enabled: false };
    cassandra.isCassandraEnabled.mockReturnValue(true);

    const result = await orchestrator.submit({
      ...baseInput,
      entityType: ApprovalEntityType.USER,
      action: ApprovalAction.CREATE,
    });

    expect(result.autoApproved).toBe(true);
    expect(requestRepo.createPendingRequest).not.toHaveBeenCalled();
  });

  it('applies directly when the flag is unset and Cassandra is disabled', async () => {
    cfg.approval = {}; // enabled undefined
    cassandra.isCassandraEnabled.mockReturnValue(false);

    const result = await orchestrator.submit({
      ...baseInput,
      entityType: ApprovalEntityType.USER,
      action: ApprovalAction.CREATE,
    });

    expect(result.autoApproved).toBe(true);
  });

  it('fails loud (503) when approvals are required but Cassandra is unavailable', async () => {
    cfg.approval = { enabled: true };
    cassandra.isCassandraEnabled.mockReturnValue(false);

    await expect(
      orchestrator.submit({
        ...baseInput,
        entityType: ApprovalEntityType.USER,
        action: ApprovalAction.CREATE,
      })
    ).rejects.toMatchObject({ statusCode: 503 });
  });
});

describe('ApprovalOrchestrator — generic optimistic locking', () => {
  it('rejects a stale BRANCH version with 409 (previously skipped for non-USER)', async () => {
    cfg.approval = { enabled: false }; // isolate the version check
    prismaMock.branchMaster.findUnique.mockResolvedValue({ updatedAt: 1 });

    await expect(
      orchestrator.submit({
        ...baseInput,
        entityType: ApprovalEntityType.BRANCH,
        action: ApprovalAction.UPDATE,
        entityId: 5,
        entityVersion: BigInt(5000),
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('proceeds when the BRANCH version matches', async () => {
    cfg.approval = { enabled: false };
    prismaMock.branchMaster.findUnique.mockResolvedValue({ updatedAt: 1 });

    const result = await orchestrator.submit({
      ...baseInput,
      entityType: ApprovalEntityType.BRANCH,
      action: ApprovalAction.UPDATE,
      entityId: 5,
      entityVersion: BigInt(1000),
    });

    expect(result.autoApproved).toBe(true);
  });

  it('returns 404 when the ROLE target no longer exists', async () => {
    cfg.approval = { enabled: false };
    prismaMock.role.findUnique.mockResolvedValue(null);

    await expect(
      orchestrator.submit({
        ...baseInput,
        entityType: ApprovalEntityType.ROLE,
        action: ApprovalAction.UPDATE,
        entityId: 9,
        entityVersion: BigInt(1000),
      })
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('skips the version check when no entityVersion is supplied', async () => {
    cfg.approval = { enabled: false };

    await orchestrator.submit({
      ...baseInput,
      entityType: ApprovalEntityType.BRANCH,
      action: ApprovalAction.UPDATE,
      entityId: 5,
    });

    expect(prismaMock.branchMaster.findUnique).not.toHaveBeenCalled();
  });
});

describe('ApprovalOrchestrator — auto-approve vs pending', () => {
  it('auto-approves when policy does not require approval', async () => {
    policyRepo.findByEntityAndAction.mockResolvedValue({
      requiresApproval: false,
      autoApproveIfMakerHasPermission: true,
    });

    const result = await orchestrator.submit({
      ...baseInput,
      entityType: ApprovalEntityType.USER,
      action: ApprovalAction.UPDATE,
      entityId: 1,
    });

    expect(result.status).toBe(ApprovalRequestStatus.APPROVED);
    expect(result.autoApproved).toBe(true);
    expect(requestRepo.createApprovedRequest).toHaveBeenCalled();
    expect(requestRepo.createPendingRequest).not.toHaveBeenCalled();
    expect(withTransactionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        module: 'approval',
        action: 'APPROVAL_APPLY_UPDATE',
        entityType: ApprovalEntityType.USER,
        entityId: 1,
      }),
      expect.any(Function)
    );
  });

  it('creates a pending request when approval is required and maker lacks permission', async () => {
    policyRepo.findByEntityAndAction.mockResolvedValue({
      requiresApproval: true,
      autoApproveIfMakerHasPermission: true,
    });
    rbac.hasPermission.mockResolvedValue(false);

    const result = await orchestrator.submit({
      ...baseInput,
      entityType: ApprovalEntityType.USER,
      action: ApprovalAction.UPDATE,
      entityId: 1,
    });

    expect(result.status).toBe(ApprovalRequestStatus.PENDING);
    expect(result.autoApproved).toBe(false);
    expect(requestRepo.createPendingRequest).toHaveBeenCalled();
    expect(requestRepo.createApprovedRequest).not.toHaveBeenCalled();
  });
});

describe('ApprovalOrchestrator — approve/cancel guards', () => {
  it('throws 404 approving a non-existent request', async () => {
    requestRepo.lockById.mockResolvedValue(null);
    await expect(orchestrator.approve(999, actor)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('blocks a maker from approving their own request', async () => {
    requestRepo.lockById.mockResolvedValue({
      id: 1,
      status: ApprovalRequestStatus.PENDING,
      currentLevel: 1,
      menuRoute: '/admin/users',
      makerId: 7,
      steps: [{ id: 5, level: 1, status: ApprovalStepStatus.PENDING }],
    });
    // super_admin passes the permission gate, so the self-approval guard is reached.
    const selfActor = { userId: 7, email: 'boss@example.com', role: UserRole.SUPER_ADMIN };

    await expect(orchestrator.approve(1, selfActor)).rejects.toThrow(/your own request/i);
  });

  it('blocks cancel by a non-maker who is not super admin (403)', async () => {
    requestRepo.lockById.mockResolvedValue({
      id: 1,
      status: ApprovalRequestStatus.PENDING,
      makerId: 7,
    });
    const other = { userId: 9, email: 'other@example.com', role: 'Manager' };

    await expect(orchestrator.cancel(1, other)).rejects.toMatchObject({ statusCode: 403 });
  });
});
