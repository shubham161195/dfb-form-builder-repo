import roleService from '@services/role.service';
import roleRepository from '@repositories/role.repository';
import approvalRequestRepository from '@repositories/approval-request.repository';
import { invalidateRoleCache } from '@application/helpers/role-cache.helper';
import { submitEntityUpdateApproval } from '@application/helpers/approval.helper';

jest.mock('@repositories/role.repository');
jest.mock('@repositories/approval-request.repository');
jest.mock('@application/helpers/role-cache.helper');
jest.mock('@application/helpers/approval.helper', () => ({
  approveEntityApprovalRequest: jest.fn(),
  rejectEntityApprovalRequest: jest.fn(),
  loadEntityListApprovalData: jest.fn().mockResolvedValue({
    pendingByEntityId: new Map(),
    pendingCreates: [],
  }),
  submitEntityCreateApproval: jest.fn(),
  submitEntityUpdateApproval: jest.fn(),
  submitEntityDeleteApproval: jest.fn(),
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRepo = roleRepository as jest.Mocked<typeof roleRepository>;
const mockedApprovalRepo = approvalRequestRepository as jest.Mocked<typeof approvalRequestRepository>;
const mockedInvalidateRoleCache = invalidateRoleCache as jest.MockedFunction<typeof invalidateRoleCache>;
const mockedSubmitUpdate = submitEntityUpdateApproval as jest.MockedFunction<typeof submitEntityUpdateApproval>;

describe('RoleService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedApprovalRepo.findPendingByEntityIds.mockResolvedValue([]);
    mockedApprovalRepo.findPendingCreates.mockResolvedValue([]);
  });

  describe('findAll', () => {
    it('should return paginated roles', async () => {
      mockedRepo.paginate.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      const result = await roleService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.pendingCreates).toEqual([]);
    });
  });

  describe('update', () => {
    it('invalidates cache when role update is applied immediately', async () => {
      const role = {
        id: 1,
        name: 'Admin',
        status: true,
        updatedAt: 1785153036,
      } as any;
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(role);
      mockedSubmitUpdate.mockResolvedValue({ kind: 'applied', data: { ...role, name: 'Super Admin' } });

      await roleService.update(1, { name: 'Super Admin' }, { userId: 1, role: 'admin' } as any);

      expect(mockedInvalidateRoleCache).toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('invalidates cache when role status changes', async () => {
      const role = { id: 2, name: 'Manager', status: true, updatedAt: 1785153036 } as any;
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(role);
      mockedSubmitUpdate.mockResolvedValue({
        kind: 'applied',
        data: { ...role, status: false },
      });

      await roleService.updateStatus(2, 'inactive', { userId: 1, role: 'admin' } as any);

      expect(mockedSubmitUpdate).toHaveBeenCalled();
      expect(mockedInvalidateRoleCache).toHaveBeenCalled();
      expect(mockedRepo.update).not.toHaveBeenCalled();
    });
  });
});
