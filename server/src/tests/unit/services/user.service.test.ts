import userService from '@services/user.service';
import userRepository from '@repositories/user.repository';
import approvalRequestRepository from '@repositories/approval-request.repository';
import roleRepository from '@repositories/role.repository';
import branchMasterRepository from '@repositories/branch-master.repository';
import fileMetadataRepository from '@repositories/file-metadata.repository';
import shiftMasterRepository from '@repositories/shift-master.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import { ApprovalRequestStatus } from '@application/constants';
import {
  assertBranchAccessible,
  resolveAccessibleBranchIds,
} from '@application/helpers/branch-access.helper';

jest.mock('@repositories/user.repository');
jest.mock('@repositories/approval-request.repository');
jest.mock('@repositories/role.repository');
jest.mock('@repositories/branch-master.repository');
jest.mock('@repositories/file-metadata.repository');
jest.mock('@repositories/shift-master.repository');
jest.mock('@services/approval-orchestrator.service');
jest.mock('@application/helpers/branch-access.helper', () => ({
  resolveAccessibleBranchIds: jest.fn(),
  assertBranchAccessible: jest.fn(),
}));
jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: { isCassandraEnabled: () => true },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRepo = userRepository as jest.Mocked<typeof userRepository>;
const mockedApprovalRequestRepo = approvalRequestRepository as jest.Mocked<
  typeof approvalRequestRepository
>;
const mockedRoleRepo = roleRepository as jest.Mocked<typeof roleRepository>;
const mockedBranchRepo = branchMasterRepository as jest.Mocked<typeof branchMasterRepository>;
const mockedFileRepo = fileMetadataRepository as jest.Mocked<typeof fileMetadataRepository>;
const mockedShiftRepo = shiftMasterRepository as jest.Mocked<typeof shiftMasterRepository>;
const mockedApproval = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;

const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('UserService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue('ALL');
  });

  describe('findAll', () => {
    it('should return paginated users', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });
      mockedApprovalRequestRepo.findPendingByEntityIds.mockResolvedValue([]);
      mockedApprovalRequestRepo.findLatestByEntityIds.mockResolvedValue([]);
      mockedApprovalRequestRepo.findPendingCreates.mockResolvedValue([]);
      mockedRoleRepo.findNamesByIds.mockResolvedValue(new Map());
      mockedBranchRepo.findNamesByIds.mockResolvedValue(new Map());

      const result = await userService.findAll({ page: 1, limit: 10 }, actor);

      expect(result.pagination.total_records).toBe(0);
      expect(result.pendingCreates).toEqual([]);
    });

    it('should attach pending approval map when includeApproval is true', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [{ id: 5, email: 'john@example.com' } as any],
        total: 1,
        page: 1,
        limit: 10,
        pages: 1,
      });
      mockedApprovalRequestRepo.findPendingByEntityIds.mockResolvedValue([
        {
          id: 11,
          entityId: 5,
          requestNo: 'APR-2026-000011',
          status: ApprovalRequestStatus.PENDING,
          action: 'update',
          createdAt: 1785153036,
          changes: {
            proposedData: { role_id: 2 },
            previousData: { role_id: 1 },
          },
        } as any,
      ]);
      mockedApprovalRequestRepo.findPendingCreates.mockResolvedValue([]);
      mockedApprovalRequestRepo.findLatestByEntityIds.mockResolvedValue([]);
      mockedRoleRepo.findNamesByIds.mockResolvedValue(new Map([[2, 'Manager']]));
      mockedBranchRepo.findNamesByIds.mockResolvedValue(new Map());

      const result = await userService.findAll(
        { page: 1, limit: 10, includeApproval: true },
        actor
      );

      expect(result.approvalByUserId.get(5)?.id).toBe(11);
      expect(result.approvalLookups.roleNames.get(2)).toBe('Manager');
    });

    it('should not surface stale rejected requests when a newer approval exists', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [{ id: 39, email: 'vinod@example.com', recordApprovalStatus: 'REJECTED' } as any],
        total: 1,
        page: 1,
        limit: 10,
        pages: 1,
      });
      mockedApprovalRequestRepo.findPendingByEntityIds.mockResolvedValue([]);
      mockedApprovalRequestRepo.findLatestByEntityIds.mockResolvedValue([
        {
          id: 14,
          entityId: 39,
          requestNo: 'APR-2026-000014',
          status: ApprovalRequestStatus.APPROVED,
          action: 'UPDATE',
          createdAt: 1785153036,
          changes: { proposedData: { name: 'vinod dhakad 1' } },
        } as any,
      ]);
      mockedApprovalRequestRepo.findPendingCreates.mockResolvedValue([]);
      mockedRoleRepo.findNamesByIds.mockResolvedValue(new Map());
      mockedBranchRepo.findNamesByIds.mockResolvedValue(new Map());

      const result = await userService.findAll(
        { page: 1, limit: 10, includeApproval: true },
        actor
      );

      expect(result.approvalByUserId.has(39)).toBe(false);
    });

    it('should skip approval queries when includeApproval is false', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [{ id: 5, email: 'john@example.com' } as any],
        total: 1,
        page: 1,
        limit: 10,
        pages: 1,
      });

      await userService.findAll({ page: 1, limit: 10, includeApproval: false }, actor);

      expect(mockedApprovalRequestRepo.findPendingByEntityIds).not.toHaveBeenCalled();
      expect(mockedApprovalRequestRepo.findLatestByEntityIds).not.toHaveBeenCalled();
      expect(mockedApprovalRequestRepo.findPendingCreates).not.toHaveBeenCalled();
    });

    it('passes accessibleIds to repository for scoped actor', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([10, 11]);
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      await userService.findAll({ page: 1, limit: 10, includeApproval: false }, actor);

      expect(mockedRepo.findWithPagination).toHaveBeenCalledWith(
        1,
        10,
        expect.objectContaining({ accessibleIds: [10, 11] })
      );
    });

    it('does not return out-of-scope pending creates for a scoped actor', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([10, 11]);
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });
      mockedApprovalRequestRepo.findPendingByEntityIds.mockResolvedValue([]);
      mockedApprovalRequestRepo.findLatestByEntityIds.mockResolvedValue([]);
      mockedApprovalRequestRepo.findPendingCreates.mockResolvedValue([
        {
          id: 21,
          changes: { proposedData: { branch_ids: [98] } },
        } as any,
        {
          id: 22,
          changes: { proposedData: { branch_ids: [11] } },
        } as any,
        {
          id: 23,
          changes: { proposedData: {} },
        } as any,
      ]);
      mockedRoleRepo.findNamesByIds.mockResolvedValue(new Map());
      mockedBranchRepo.findNamesByIds.mockResolvedValue(new Map());

      const result = await userService.findAll(
        { page: 1, limit: 10, includeApproval: true, skipCache: true },
        actor
      );

      expect(result.pendingCreates.map((request) => request.id)).toEqual([22]);
    });
  });

  describe('findById', () => {
    it('throws when user is outside actor branch scope', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([1]);
      mockedRepo.findById.mockResolvedValue({
        id: 5,
        branchId: 99,
        branches: [],
      } as any);

      await expect(userService.findById(5, actor, true)).rejects.toThrow(
        'User with id 5 not found'
      );
    });
  });

  describe('scoped collections', () => {
    it('passes accessibleIds to the active user query', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([10, 11]);
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10_000,
        pages: 0,
      });

      await userService.findAllActive(actor, true);

      expect(mockedRepo.findWithPagination).toHaveBeenCalledWith(
        1,
        10_000,
        expect.objectContaining({ status: 'ACTIVE', accessibleIds: [10, 11] })
      );
    });

    it('passes accessibleIds to the export query', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([10, 11]);
      mockedRepo.findForExport.mockRejectedValue(new Error('stop after query'));

      await expect(userService.exportToExcel({}, actor)).rejects.toThrow('stop after query');

      expect(mockedRepo.findForExport).toHaveBeenCalledWith(
        expect.objectContaining({ accessibleIds: [10, 11] })
      );
    });
  });

  describe('create', () => {
    it('validates photo and assigned branches and maps API fields', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([10, 11]);
      mockedFileRepo.findById.mockResolvedValue({ id: 7 } as any);
      mockedShiftRepo.findById.mockResolvedValue({ id: 5 } as any);
      mockedApproval.submit.mockResolvedValue({
        status: ApprovalRequestStatus.PENDING,
        approvalRequestId: 11,
        requestNo: 'APR-2026-000011',
        autoApproved: false,
      });

      await userService.create(
        {
          name: 'New',
          email: 'NEW@example.com',
          password: 'secret123',
          mobile_no2: '2222222222',
          remarks: 'Test user',
          photo_id: 7,
          shift_id: 5,
          branch_ids: [10, 11],
        },
        actor
      );

      expect(mockedFileRepo.findById).toHaveBeenCalledWith(7);
      expect(mockedShiftRepo.findById).toHaveBeenCalledWith(5);
      expect(assertBranchAccessible).toHaveBeenCalledWith(10, [10, 11]);
      expect(assertBranchAccessible).toHaveBeenCalledWith(11, [10, 11]);
      expect(mockedApproval.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedData: expect.objectContaining({
            email: 'new@example.com',
            mobileNo2: '2222222222',
            remarks: 'Test user',
            photoId: 7,
            shift_id: 5,
          }),
        })
      );
    });

    it('rejects a missing shift before submitting approval', async () => {
      mockedShiftRepo.findById.mockResolvedValue(null);

      await expect(
        userService.create(
          {
            name: 'New',
            email: 'new@example.com',
            password: 'secret123',
            shift_id: 404,
          },
          actor
        )
      ).rejects.toThrow('Shift with id 404 not found');

      expect(mockedApproval.submit).not.toHaveBeenCalled();
    });

    it('rejects a missing photo before submitting approval', async () => {
      mockedFileRepo.findById.mockResolvedValue(null);

      await expect(
        userService.create(
          {
            name: 'New',
            email: 'new@example.com',
            password: 'secret123',
            photo_id: 404,
          },
          actor
        )
      ).rejects.toThrow('File with id 404 not found');

      expect(mockedApproval.submit).not.toHaveBeenCalled();
    });

    it('should return applied result when auto-approved', async () => {
      mockedApproval.submit.mockResolvedValue({
        status: ApprovalRequestStatus.APPROVED,
        approvalRequestId: 10,
        requestNo: 'APR-2026-000010',
        entityId: 5,
        autoApproved: true,
      });
      mockedRepo.findByIdUnscoped.mockResolvedValue({ id: 5, email: 'new@example.com' } as any);

      const result = await userService.create(
        { name: 'New', email: 'new@example.com', password: 'secret123' } as any,
        actor
      );

      expect(result.kind).toBe('applied');
      if (result.kind === 'applied') {
        expect(result.data.id).toBe(5);
      }
    });

    it('should return pending result when approval is required', async () => {
      mockedApproval.submit.mockResolvedValue({
        status: ApprovalRequestStatus.PENDING,
        approvalRequestId: 11,
        requestNo: 'APR-2026-000011',
        autoApproved: false,
      });

      const result = await userService.create(
        { name: 'New', email: 'new@example.com', password: 'secret123' } as any,
        actor
      );

      expect(result.kind).toBe('pending');
      if (result.kind === 'pending') {
        expect(result.approvalRequestId).toBe(11);
      }
      expect(mockedRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('should return applied result when auto-approved', async () => {
      const user = {
        id: 5,
        email: 'user@example.com',
        status: 'ACTIVE',
        updatedAt: 1785153036,
      } as any;
      mockedRepo.findByIdForStatusUpdate
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce({ ...user, status: 'INACTIVE' });
      mockedApproval.submit.mockResolvedValue({
        status: ApprovalRequestStatus.APPROVED,
        approvalRequestId: 20,
        requestNo: 'APR-2026-000020',
        entityId: 5,
        autoApproved: true,
      });

      const result = await userService.updateStatus(5, 'inactive', actor);

      expect(result?.kind).toBe('applied');
      expect(mockedApproval.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'UPDATE',
          entityId: 5,
          proposedData: { status: 'INACTIVE' },
        })
      );
      expect(mockedRepo.update).not.toHaveBeenCalled();
    });

    it('should return pending result when approval is required', async () => {
      mockedRepo.findByIdForStatusUpdate.mockResolvedValue({
        id: 5,
        email: 'user@example.com',
        status: 'ACTIVE',
        updatedAt: 1785153036,
      } as any);
      mockedApproval.submit.mockResolvedValue({
        status: ApprovalRequestStatus.PENDING,
        approvalRequestId: 21,
        requestNo: 'APR-2026-000021',
        entityId: 5,
        autoApproved: false,
      });

      const result = await userService.updateStatus(5, 'inactive', actor);

      expect(result?.kind).toBe('pending');
      if (result?.kind === 'pending') {
        expect(result.approvalRequestId).toBe(21);
      }
      expect(mockedRepo.update).not.toHaveBeenCalled();
    });
  });

  describe('approval actions', () => {
    it('rejects approval of an update for an out-of-scope user', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([10]);
      mockedApprovalRequestRepo.findById.mockResolvedValue({
        id: 31,
        entityType: 'USER',
        action: 'UPDATE',
        entityId: 5,
        changes: { proposedData: { name: 'Updated' } },
      } as any);
      mockedRepo.findByIdUnscoped.mockResolvedValue({
        id: 5,
        branchId: 99,
        branches: [],
      } as any);

      await expect(userService.approveApprovalRequest(31, actor)).rejects.toThrow(
        'User with id 5 not found'
      );

      expect(mockedApproval.approve).not.toHaveBeenCalled();
    });

    it('rejects approval of a create with an inaccessible branch', async () => {
      (resolveAccessibleBranchIds as jest.Mock).mockResolvedValue([10]);
      mockedApprovalRequestRepo.findById.mockResolvedValue({
        id: 32,
        entityType: 'USER',
        action: 'CREATE',
        entityId: null,
        changes: { proposedData: { branch_ids: [99, 10] } },
      } as any);
      (assertBranchAccessible as jest.Mock).mockImplementationOnce((branchId: number) => {
        throw new Error(`Branch with id ${branchId} not found`);
      });

      await expect(userService.approveApprovalRequest(32, actor)).rejects.toThrow(
        'Branch with id 99 not found'
      );

      expect(mockedApproval.approve).not.toHaveBeenCalled();
    });
  });
});
