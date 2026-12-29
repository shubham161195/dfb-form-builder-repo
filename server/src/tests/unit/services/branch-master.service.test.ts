import branchMasterService from '@services/branch-master.service';
import branchMasterRepository from '@repositories/branch-master.repository';
import branchVendorAssignmentRepository from '@repositories/branch-vendor-assignment.repository';
import approvalRequestRepository from '@repositories/approval-request.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import stateMasterRepository from '@repositories/state-master.repository';
import districtMasterRepository from '@repositories/district-master.repository';
import cityMasterRepository from '@repositories/city-master.repository';
import userRepository from '@repositories/user.repository';
import roTypesRepository from '@repositories/ro-types.repository';
import roOwnershipTypeRepository from '@repositories/ro-ownership-type.repository';
import menuCardRepository from '@repositories/menu-card.repository';
import {
  assertBranchAccessible,
  resolveAccessibleBranchIds,
} from '@application/helpers/branch-access.helper';
import {
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
} from '@application/helpers/approval.helper';
import { getBranchCache, setBranchCache } from '@application/helpers/branch-cache.helper';
import { ApprovalEntityType } from '@application/constants';
import { ConflictException, NotFoundException } from '@application/errors/exceptions';
import { UserRole } from '@constants/user.constants';

jest.mock('@repositories/branch-master.repository');
jest.mock('@repositories/branch-vendor-assignment.repository', () => ({
  __esModule: true,
  default: {
    findExistingBranchIds: jest.fn(),
    findExistingVendorSkuIds: jest.fn(),
    findExistingVendorMaterialIds: jest.fn(),
    findExistingSkuPairs: jest.fn(),
    findExistingMaterialPairs: jest.fn(),
    createMany: jest.fn(),
    countAssignments: jest.fn(),
    findAssignments: jest.fn(),
    findAssignmentsByBranchIds: jest.fn(),
    replaceForBranches: jest.fn(),
    deletePairs: jest.fn(),
  },
}));
jest.mock('@services/approval-orchestrator.service', () => ({
  __esModule: true,
  default: {
    submit: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
  },
}));
jest.mock('@repositories/approval-request.repository');
jest.mock('@repositories/state-master.repository');
jest.mock('@repositories/district-master.repository');
jest.mock('@repositories/city-master.repository');
jest.mock('@repositories/user.repository');
jest.mock('@repositories/ro-types.repository');
jest.mock('@repositories/ro-ownership-type.repository');
jest.mock('@repositories/menu-card.repository');
jest.mock('@application/helpers/branch-access.helper');
jest.mock('@application/helpers/branch-cache.helper');
jest.mock('@application/helpers/approval.helper', () => ({
  ...jest.requireActual('@application/helpers/approval.helper'),
  loadEntityListApprovalData: jest.fn(),
  submitEntityCreateApproval: jest.fn(),
  submitEntityUpdateApproval: jest.fn(),
}));
jest.mock('@helpers/cassandra.helper', () => ({
  __esModule: true,
  default: {
    isCassandraEnabled: jest.fn().mockReturnValue(true),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRepo = branchMasterRepository as jest.Mocked<typeof branchMasterRepository>;
const mockedAssignmentRepo = branchVendorAssignmentRepository as jest.Mocked<
  typeof branchVendorAssignmentRepository
>;
const mockedOrchestrator = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;
const mockedApprovalRepo = approvalRequestRepository as jest.Mocked<
  typeof approvalRequestRepository
>;
const mockedState = stateMasterRepository as jest.Mocked<typeof stateMasterRepository>;
const mockedDistrict = districtMasterRepository as jest.Mocked<typeof districtMasterRepository>;
const mockedCity = cityMasterRepository as jest.Mocked<typeof cityMasterRepository>;
const mockedUser = userRepository as jest.Mocked<typeof userRepository>;
const mockedRoTypes = roTypesRepository as jest.Mocked<typeof roTypesRepository>;
const mockedRoOwnershipType = roOwnershipTypeRepository as jest.Mocked<
  typeof roOwnershipTypeRepository
>;
const mockedMenuCard = menuCardRepository as jest.Mocked<typeof menuCardRepository>;
const mockedResolveAccess = resolveAccessibleBranchIds as jest.MockedFunction<
  typeof resolveAccessibleBranchIds
>;
const mockedAssertAccess = assertBranchAccessible as jest.MockedFunction<
  typeof assertBranchAccessible
>;
const mockedLoadApproval = loadEntityListApprovalData as jest.MockedFunction<
  typeof loadEntityListApprovalData
>;
const mockedSubmitCreate = submitEntityCreateApproval as jest.MockedFunction<
  typeof submitEntityCreateApproval
>;
const mockedSubmitUpdate = submitEntityUpdateApproval as jest.MockedFunction<
  typeof submitEntityUpdateApproval
>;
const mockedGetCache = getBranchCache as jest.MockedFunction<typeof getBranchCache>;
const mockedSetCache = setBranchCache as jest.MockedFunction<typeof setBranchCache>;

const normalActor = { userId: 9, email: 'user@example.com', role: 'user' };
const superAdminActor = {
  userId: 1,
  email: 'admin@example.com',
  role: UserRole.SUPER_ADMIN,
};
const assignmentActor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('BranchMasterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedApprovalRepo.findPendingByEntityIds.mockResolvedValue([]);
    mockedApprovalRepo.findPendingCreates.mockResolvedValue([]);
    mockedResolveAccess.mockResolvedValue('ALL');
    mockedAssertAccess.mockImplementation(() => undefined);
    mockedLoadApproval.mockResolvedValue({
      pendingByEntityId: new Map(),
      pendingCreates: [],
    });
    mockedGetCache.mockResolvedValue(null);
    mockedSetCache.mockResolvedValue();
  });

  describe('findAll', () => {
    it('should return paginated branches', async () => {
      mockedRepo.findListWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      const result = await branchMasterService.findAll({ page: 1, limit: 10 }, superAdminActor);

      expect(result.pagination.total_records).toBe(0);
      expect(result.pendingCreates).toEqual([]);
    });

    it('scopes non-admin users to accessible branch ids', async () => {
      mockedResolveAccess.mockResolvedValue([1, 2]);
      mockedRepo.findListWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      await branchMasterService.findAll({ page: 1, limit: 10 }, normalActor);

      expect(mockedRepo.findListWithPagination).toHaveBeenCalledWith(
        1,
        10,
        expect.objectContaining({ accessibleIds: [1, 2] })
      );
    });

    it('does not pass accessible ids for super admins', async () => {
      mockedResolveAccess.mockResolvedValue('ALL');
      mockedRepo.findListWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      await branchMasterService.findAll({ page: 1, limit: 10 }, superAdminActor);

      expect(mockedRepo.findListWithPagination).toHaveBeenCalledWith(
        1,
        10,
        expect.not.objectContaining({ accessibleIds: expect.anything() })
      );
    });

    it('filters pending creates to the current maker for scoped users', async () => {
      mockedResolveAccess.mockResolvedValue([1]);
      mockedRepo.findListWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });
      mockedLoadApproval.mockResolvedValue({
        pendingByEntityId: new Map(),
        pendingCreates: [{ makerId: 9 }, { makerId: 10 }] as never,
      });

      const result = await branchMasterService.findAll({}, normalActor);

      expect(result.pendingCreates).toEqual([{ makerId: 9 }]);
    });
  });

  describe('findById', () => {
    it('rejects an inaccessible branch as not found', async () => {
      mockedResolveAccess.mockResolvedValue([1]);
      mockedRepo.findWithHierarchy.mockResolvedValue({ id: 9 } as never);
      mockedAssertAccess.mockImplementation(() => {
        throw new Error('Branch with id 9 not found');
      });

      await expect(branchMasterService.findById(9, normalActor, true)).rejects.toThrow(
        /not found/i
      );
      expect(mockedAssertAccess).toHaveBeenCalledWith(9, [1]);
    });
  });

  describe('scoped hierarchy reads', () => {
    it('builds a tree from accessible branches and promotes scoped orphans to roots', async () => {
      mockedResolveAccess.mockResolvedValue([2]);
      mockedRepo.findAllForTree.mockResolvedValue([
        {
          id: 2,
          parentId: 1,
          branchName: 'Child',
          branchCode: 'C',
          address: null,
          contactNo: null,
          stateId: 1,
          districtId: 2,
          cityId: 3,
          status: 'ACTIVE',
          createdAt: 1785153036,
          updatedAt: 1785153036,
        },
      ] as never);

      const tree = await branchMasterService.findBranchTree(normalActor, true, true);

      expect(mockedRepo.findAllForTree).toHaveBeenCalledWith(true, [2]);
      expect(tree.map((node) => node.id)).toEqual([2]);
    });

    it('checks parent access and scopes direct children', async () => {
      mockedResolveAccess.mockResolvedValue([1, 2]);
      mockedRepo.findById.mockResolvedValue({ id: 1 } as never);
      mockedRepo.findChildren.mockResolvedValue([]);

      await branchMasterService.findChildren(1, normalActor, true, true);

      expect(mockedAssertAccess).toHaveBeenCalledWith(1, [1, 2]);
      expect(mockedRepo.findChildren).toHaveBeenCalledWith(1, true, [1, 2]);
    });

    it('returns accessible descendants through an inaccessible intermediate branch', async () => {
      mockedResolveAccess.mockResolvedValue([1, 3]);
      mockedRepo.findById.mockResolvedValue({ id: 1 } as never);
      mockedRepo.findAllForTree.mockResolvedValue([
        { id: 2, parentId: 1 },
        { id: 3, parentId: 2 },
      ] as never);

      const descendants = await branchMasterService.findAllDescendants(1, normalActor);

      expect(mockedAssertAccess).toHaveBeenCalledWith(1, [1, 3]);
      expect(mockedRepo.findAllForTree).toHaveBeenCalledWith(true);
      expect(descendants.map((branch) => branch.id)).toEqual([3]);
    });

    it('scopes root and active branch reads', async () => {
      mockedResolveAccess.mockResolvedValue([2, 3]);
      mockedRepo.findRootBranches.mockResolvedValue([]);
      mockedRepo.findActive.mockResolvedValue([]);

      await branchMasterService.findRootBranches(normalActor, true, true);
      await branchMasterService.findAllActive(normalActor, true);

      expect(mockedRepo.findRootBranches).toHaveBeenCalledWith(true, [2, 3]);
      expect(mockedRepo.findActive).toHaveBeenCalledWith(undefined, undefined, [2, 3]);
    });
  });

  describe('isBranchCodeExists', () => {
    it('should return true when branch code exists', async () => {
      mockedRepo.codeExists.mockResolvedValue(true);
      await expect(branchMasterService.isBranchCodeExists('M001')).resolves.toBe(true);
    });
  });

  describe('create location validation', () => {
    const actor = { userId: 1, roleIds: [1], email: 'actor@example.com' };
    const base = {
      branch_name: 'A',
      branch_code: 'A1',
      state_id: 1,
      district_id: 2,
      city_id: 3,
    };

    it('rejects when district does not belong to state', async () => {
      mockedState.findById.mockResolvedValue({ id: 1 } as never);
      mockedDistrict.findById.mockResolvedValue({ id: 2, stateId: 99 } as never);
      mockedCity.findById.mockResolvedValue({ id: 3, districtId: 2 } as never);

      await expect(branchMasterService.create(base, actor)).rejects.toThrow(/district/i);
    });

    it('rejects when city does not belong to district', async () => {
      mockedState.findById.mockResolvedValue({ id: 1 } as never);
      mockedDistrict.findById.mockResolvedValue({ id: 2, stateId: 1 } as never);
      mockedCity.findById.mockResolvedValue({ id: 3, districtId: 99 } as never);

      await expect(branchMasterService.create(base, actor)).rejects.toThrow(/city/i);
    });

    it('rejects when state not found', async () => {
      mockedState.findById.mockResolvedValue(null);

      await expect(branchMasterService.create(base, actor)).rejects.toThrow(/state/i);
    });
  });

  describe('create branch assignment', () => {
    const payload = {
      branch_name: 'A',
      branch_code: 'A1',
      state_id: 1,
      district_id: 2,
      city_id: 3,
    };

    beforeEach(() => {
      mockedState.findById.mockResolvedValue({ id: 1 } as never);
      mockedDistrict.findById.mockResolvedValue({ id: 2, stateId: 1 } as never);
      mockedCity.findById.mockResolvedValue({ id: 3, districtId: 2 } as never);
    });

    it('sets createdBy and auto-assigns pending creates for non-admin users', async () => {
      mockedSubmitCreate.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 1,
        requestNo: 'BR-1',
        entityId: 41,
      });

      await branchMasterService.create(payload, normalActor);

      expect(mockedSubmitCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedData: expect.objectContaining({ createdBy: normalActor.userId }),
        }),
        expect.any(Function)
      );
      expect(mockedUser.ensureUserBranch).toHaveBeenCalledWith(normalActor.userId, 41);
    });

    it('skips auto-assignment for super admins', async () => {
      mockedSubmitCreate.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 1,
        requestNo: 'BR-1',
        entityId: 42,
      });

      await branchMasterService.create(payload, superAdminActor);

      expect(mockedUser.ensureUserBranch).not.toHaveBeenCalled();
    });

    it('auto-assigns an immediately applied create for non-admin users', async () => {
      mockedSubmitCreate.mockResolvedValue({
        kind: 'applied',
        data: { id: 43 } as never,
      });

      await branchMasterService.create(payload, normalActor);

      expect(mockedUser.ensureUserBranch).toHaveBeenCalledWith(normalActor.userId, 43);
    });
  });

  describe('create extended relation fields', () => {
    const actor = { userId: 1, roleIds: [1], email: 'actor@example.com' };
    const base = {
      branch_name: 'A',
      branch_code: 'A1',
      state_id: 1,
      district_id: 2,
      city_id: 3,
    };

    beforeEach(() => {
      mockedState.findById.mockResolvedValue({ id: 1 } as never);
      mockedDistrict.findById.mockResolvedValue({ id: 2, stateId: 1 } as never);
      mockedCity.findById.mockResolvedValue({ id: 3, districtId: 2 } as never);
    });

    it('rejects create when ro_type_id does not exist', async () => {
      mockedRoTypes.findByIdUnscoped.mockResolvedValue(null);

      await expect(
        branchMasterService.create({ ...base, ro_type_id: 999 }, actor)
      ).rejects.toThrow(/RO type/i);
      expect(mockedSubmitCreate).not.toHaveBeenCalled();
    });

    it('rejects create when ro_ownership_type_id does not exist', async () => {
      mockedRoOwnershipType.findByIdUnscoped.mockResolvedValue(null);

      await expect(
        branchMasterService.create({ ...base, ro_ownership_type_id: 999 }, actor)
      ).rejects.toThrow(/RO ownership type/i);
    });

    it('rejects create when menu_card_id does not exist', async () => {
      mockedMenuCard.findByIdUnscoped.mockResolvedValue(null);

      await expect(
        branchMasterService.create({ ...base, menu_card_id: 999 }, actor)
      ).rejects.toThrow(/Menu card/i);
    });

    it('persists extended fields on create payload path', async () => {
      mockedRoTypes.findByIdUnscoped.mockResolvedValue({ id: 1 } as never);
      mockedRoOwnershipType.findByIdUnscoped.mockResolvedValue({ id: 2 } as never);
      mockedMenuCard.findByIdUnscoped.mockResolvedValue({ id: 3 } as never);
      mockedSubmitCreate.mockResolvedValue({
        kind: 'applied',
        data: { id: 50 } as never,
      });

      await branchMasterService.create(
        {
          ...base,
          pin: '411001',
          lat: 18.5204,
          long: 73.8567,
          ro_type_id: 1,
          ro_ownership_type_id: 2,
          menu_card_id: 3,
          account_name: 'Acme Cafe',
          account_number: '1234567890',
          ifsc: 'HDFC0001234',
          upi_id: 'acme@hdfc',
        },
        actor
      );

      expect(mockedSubmitCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedData: expect.objectContaining({
            pin: '411001',
            lat: 18.5204,
            long: 73.8567,
            roTypeId: 1,
            roOwnershipTypeId: 2,
            menuCardId: 3,
            accountName: 'Acme Cafe',
            accountNumber: '1234567890',
            ifsc: 'HDFC0001234',
            upiId: 'acme@hdfc',
          }),
        }),
        expect.any(Function)
      );
    });
  });

  describe('update extended relation fields', () => {
    const actor = { userId: 1, roleIds: [1], email: 'actor@example.com' };
    const existingBranch = {
      id: 5,
      branchName: 'A',
      branchCode: 'A1',
      address: null,
      contactNo: null,
      stateId: 1,
      districtId: 2,
      cityId: 3,
      parentId: null,
      pin: null,
      lat: null,
      long: null,
      roTypeId: null,
      roOwnershipTypeId: null,
      menuCardId: null,
      accountName: null,
      accountNumber: null,
      ifsc: null,
      upiId: null,
      status: 'ACTIVE',
      updatedAt: 1785153036,
    };

    beforeEach(() => {
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(existingBranch as never);
    });

    it('rejects update when ro_type_id does not exist', async () => {
      mockedRoTypes.findByIdUnscoped.mockResolvedValue(null);

      await expect(
        branchMasterService.update(5, { ro_type_id: 999 }, actor)
      ).rejects.toThrow(/RO type/i);
      expect(mockedSubmitUpdate).not.toHaveBeenCalled();
    });

    it('persists extended fields on update payload path', async () => {
      mockedRoTypes.findByIdUnscoped.mockResolvedValue({ id: 1 } as never);
      mockedSubmitUpdate.mockResolvedValue({
        kind: 'applied',
        data: { id: 5, branchName: 'A', branchCode: 'A1' } as never,
      });

      await branchMasterService.update(5, { ro_type_id: 1, pin: '411001' }, actor);

      expect(mockedSubmitUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          proposedData: expect.objectContaining({ roTypeId: 1, pin: '411001' }),
        }),
        expect.any(Function)
      );
    });
  });

  describe('assignVendor', () => {
    const payload = {
      vendor_sku: [{ branch_id: 1, vendor_sku_id: 2 }],
      vendor_material: [{ branch_id: 1, vendor_material_id: 3 }],
    };

    beforeEach(() => {
      mockedAssignmentRepo.findExistingBranchIds.mockResolvedValue([1]);
      mockedAssignmentRepo.findExistingVendorSkuIds.mockResolvedValue([2]);
      mockedAssignmentRepo.findExistingVendorMaterialIds.mockResolvedValue([3]);
      mockedAssignmentRepo.findExistingSkuPairs.mockResolvedValue([]);
      mockedAssignmentRepo.findExistingMaterialPairs.mockResolvedValue([]);
    });

    it('returns pending when not auto-approved', async () => {
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: false,
        approvalRequestId: 10,
        requestNo: 'APR-1',
        entityId: undefined,
        status: 'PENDING',
      } as never);

      const result = await branchMasterService.assignVendor(payload, assignmentActor as never);

      expect(result.kind).toBe('pending');
      expect(mockedOrchestrator.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
          action: 'CREATE',
          menuRoute: '/admin/branches',
          proposedData: payload,
        })
      );
    });

    it('returns applied with links_created when auto-approved', async () => {
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 11,
        requestNo: 'APR-2',
        entityId: 2,
        status: 'APPROVED',
      } as never);

      const result = await branchMasterService.assignVendor(payload, assignmentActor as never);

      expect(result).toEqual({
        kind: 'applied',
        data: { ...payload, links_created: 2 },
        approvalRequestId: 11,
        requestNo: 'APR-2',
      });
    });

    it('throws NotFoundException when branch missing', async () => {
      mockedAssignmentRepo.findExistingBranchIds.mockResolvedValue([]);

      await expect(
        branchMasterService.assignVendor(payload, assignmentActor as never)
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockedOrchestrator.submit).not.toHaveBeenCalled();
    });

    it('throws ConflictException when pair exists', async () => {
      mockedAssignmentRepo.findExistingSkuPairs.mockResolvedValue([
        { branchId: 1, vendorSkuId: 2 },
      ]);

      await expect(
        branchMasterService.assignVendor(payload, assignmentActor as never)
      ).rejects.toBeInstanceOf(ConflictException);
      expect(mockedOrchestrator.submit).not.toHaveBeenCalled();
    });

    it('throws ConflictException for duplicate pairs in request', async () => {
      await expect(
        branchMasterService.assignVendor(
          {
            vendor_sku: [
              { branch_id: 1, vendor_sku_id: 2 },
              { branch_id: 1, vendor_sku_id: 2 },
            ],
          },
          assignmentActor as never
        )
      ).rejects.toBeInstanceOf(ConflictException);
      expect(mockedOrchestrator.submit).not.toHaveBeenCalled();
    });
  });

  describe('updateVendorAssignments', () => {
    const payload = {
      vendor_sku: [{ branch_id: 1, vendor_sku_id: 2 }],
      vendor_material: [{ branch_id: 1, vendor_material_id: 3 }],
    };

    beforeEach(() => {
      mockedAssignmentRepo.findExistingBranchIds.mockResolvedValue([1]);
      mockedAssignmentRepo.findExistingVendorSkuIds.mockResolvedValue([2]);
      mockedAssignmentRepo.findExistingVendorMaterialIds.mockResolvedValue([3]);
      mockedAssignmentRepo.findAssignmentsByBranchIds.mockResolvedValue({
        vendor_sku: [],
        vendor_material: [],
      });
    });

    it('submits UPDATE with previousData snapshot', async () => {
      mockedAssignmentRepo.findAssignmentsByBranchIds.mockResolvedValue({
        vendor_sku: [
          {
            id: 1,
            branchId: 1,
            vendorSkuId: 9,
            createdAt: 1785153036,
            updatedAt: 1785153036,
          } as never,
        ],
        vendor_material: [],
      });
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: false,
        approvalRequestId: 12,
        requestNo: 'APR-12',
        status: 'PENDING',
      } as never);

      const result = await branchMasterService.updateVendorAssignments(
        payload,
        assignmentActor as never
      );

      expect(result.kind).toBe('pending');
      expect(mockedOrchestrator.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
          action: 'UPDATE',
          menuRoute: '/admin/branches',
          previousData: {
            vendor_sku: [{ branch_id: 1, vendor_sku_id: 9 }],
            vendor_material: [],
          },
          proposedData: payload,
        })
      );
    });
  });

  describe('deleteVendorAssignments', () => {
    const payload = {
      vendor_sku: [{ branch_id: 1, vendor_sku_id: 2 }],
      vendor_material: [{ branch_id: 1, vendor_material_id: 3 }],
    };

    beforeEach(() => {
      mockedAssignmentRepo.findExistingBranchIds.mockResolvedValue([1]);
      mockedAssignmentRepo.findExistingVendorSkuIds.mockResolvedValue([2]);
      mockedAssignmentRepo.findExistingVendorMaterialIds.mockResolvedValue([3]);
      mockedAssignmentRepo.findExistingSkuPairs.mockResolvedValue([
        { branchId: 1, vendorSkuId: 2 },
      ]);
      mockedAssignmentRepo.findExistingMaterialPairs.mockResolvedValue([]);
    });

    it('submits DELETE when pairs exist', async () => {
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 13,
        requestNo: 'APR-13',
        status: 'APPROVED',
      } as never);

      const result = await branchMasterService.deleteVendorAssignments(
        payload,
        assignmentActor as never
      );

      expect(result).toEqual({
        kind: 'applied',
        data: { ...payload, links_deleted: 2 },
        approvalRequestId: 13,
        requestNo: 'APR-13',
      });
      expect(mockedOrchestrator.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
          action: 'DELETE',
          menuRoute: '/admin/branches',
          proposedData: payload,
        })
      );
    });

    it('throws NotFoundException when no pairs exist', async () => {
      mockedAssignmentRepo.findExistingSkuPairs.mockResolvedValue([]);
      mockedAssignmentRepo.findExistingMaterialPairs.mockResolvedValue([]);

      await expect(
        branchMasterService.deleteVendorAssignments(payload, assignmentActor as never)
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockedOrchestrator.submit).not.toHaveBeenCalled();
    });
  });

  describe('listVendorAssignments', () => {
    it('returns paginated vendor_sku and vendor_material', async () => {
      mockedAssignmentRepo.countAssignments.mockResolvedValue(3);
      mockedAssignmentRepo.findAssignments.mockResolvedValue({
        vendor_sku: [
          {
            id: 1,
            branchId: 1,
            vendorSkuId: 2,
            createdAt: 1785153036,
            updatedAt: 1785153036,
          } as never,
        ],
        vendor_material: [],
      });

      const result = await branchMasterService.listVendorAssignments({
        page: 1,
        limit: 10,
        branch_id: 1,
      });

      expect(result.vendor_sku).toHaveLength(1);
      expect(result.vendor_material).toHaveLength(0);
      expect(result.pagination.total_records).toBe(3);
    });
  });
});
