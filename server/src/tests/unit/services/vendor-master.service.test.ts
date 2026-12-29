jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    VendorMasterStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/vendor-master.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
    findById: jest.fn(),
    findByIdUnscoped: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    nameExists: jest.fn(),
  },
}));

jest.mock('@repositories/vendor-assignment.repository', () => ({
  __esModule: true,
  default: {
    findExistingVendorIds: jest.fn(),
    findExistingSkuIds: jest.fn(),
    findExistingMaterialIds: jest.fn(),
    findExistingSkuPairs: jest.fn(),
    findExistingMaterialPairs: jest.fn(),
    createMany: jest.fn(),
    countAssignments: jest.fn(),
    findAssignments: jest.fn(),
    findAssignmentsByVendorIds: jest.fn(),
    findActiveAssignedSkusByVendorId: jest.fn(),
    findActiveAssignedMaterialsByVendorId: jest.fn(),
    replaceForVendors: jest.fn(),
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

jest.mock('@repositories/approval-request.repository', () => ({
  __esModule: true,
  default: {
    findById: jest.fn(),
    findPendingByEntityIds: jest.fn().mockResolvedValue(new Map()),
    findLatestByEntityIds: jest.fn().mockResolvedValue(new Map()),
    findPendingCreates: jest.fn().mockResolvedValue([]),
  },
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

import vendorMasterService from '@services/vendor-master.service';
import vendorMasterRepository from '@repositories/vendor-master.repository';
import vendorAssignmentRepository from '@repositories/vendor-assignment.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import approvalRequestRepository from '@repositories/approval-request.repository';
import { ApprovalEntityType } from '@application/constants';
import { ConflictException, NotFoundException } from '@application/errors/exceptions';

const mockedRepo = vendorMasterRepository as jest.Mocked<typeof vendorMasterRepository>;
const mockedAssignmentRepo = vendorAssignmentRepository as jest.Mocked<
  typeof vendorAssignmentRepository
>;
const mockedOrchestrator = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;
const mockedApprovalRepo = approvalRequestRepository as jest.Mocked<
  typeof approvalRequestRepository
>;
const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('VendorMasterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a vendor_master', async () => {
      const record = {
        id: 1,
        name: 'Sample',
        description: null,
        phone1: '9876543210',
        phone2: '9876543210',
        email: 'vendor@example.com',
        addess: 'Address',
        note: 'Note',
      };
      mockedRepo.nameExists.mockResolvedValue(false);
      mockedRepo.create.mockResolvedValue(record as never);
      mockedRepo.findByIdUnscoped.mockResolvedValue(record as never);
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 1,
        requestNo: 'APR-0',
        entityId: 1,
        status: 'APPROVED',
      } as never);

      await expect(
        vendorMasterService.create(
          {
            name: 'Sample',
            phone1: '9876543210',
            phone2: '9876543210',
            email: 'vendor@example.com',
            addess: 'Address',
            Note: 'Note',
          },
          actor as never
        )
      ).resolves.toBeTruthy();
    });
  });

  describe('assign', () => {
    const payload = {
      sku: [{ vendor_id: 1, sku_id: 2 }],
      material: [{ vendor_id: 1, material_id: 3 }],
    };

    beforeEach(() => {
      mockedAssignmentRepo.findExistingVendorIds.mockResolvedValue([1]);
      mockedAssignmentRepo.findExistingSkuIds.mockResolvedValue([2]);
      mockedAssignmentRepo.findExistingMaterialIds.mockResolvedValue([3]);
      mockedAssignmentRepo.findExistingSkuPairs.mockResolvedValue([]);
      mockedAssignmentRepo.findExistingMaterialPairs.mockResolvedValue([]);
    });

    it('should submit assignment for approval when pending', async () => {
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: false,
        approvalRequestId: 10,
        requestNo: 'APR-1',
        entityId: undefined,
        status: 'PENDING',
      } as never);

      const result = await vendorMasterService.assign(payload, actor as never);

      expect(result.kind).toBe('pending');
      expect(mockedOrchestrator.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          entityType: 'VENDOR_ASSIGNMENT',
          proposedData: payload,
        })
      );
    });

    it('should return applied result when auto-approved', async () => {
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 11,
        requestNo: 'APR-2',
        entityId: 2,
        status: 'APPROVED',
      } as never);

      const result = await vendorMasterService.assign(payload, actor as never);

      expect(result).toEqual({
        kind: 'applied',
        data: { ...payload, links_created: 2 },
        approvalRequestId: 11,
        requestNo: 'APR-2',
      });
    });

    it('should throw NotFoundException when vendor missing', async () => {
      mockedAssignmentRepo.findExistingVendorIds.mockResolvedValue([]);

      await expect(vendorMasterService.assign(payload, actor as never)).rejects.toBeInstanceOf(
        NotFoundException
      );
      expect(mockedOrchestrator.submit).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when pair already exists', async () => {
      mockedAssignmentRepo.findExistingSkuPairs.mockResolvedValue([{ vendorId: 1, skuId: 2 }]);

      await expect(vendorMasterService.assign(payload, actor as never)).rejects.toBeInstanceOf(
        ConflictException
      );
      expect(mockedOrchestrator.submit).not.toHaveBeenCalled();
    });

    it('should throw ConflictException for duplicate pairs in request', async () => {
      await expect(
        vendorMasterService.assign(
          {
            sku: [
              { vendor_id: 1, sku_id: 2 },
              { vendor_id: 1, sku_id: 2 },
            ],
          },
          actor as never
        )
      ).rejects.toBeInstanceOf(ConflictException);
      expect(mockedOrchestrator.submit).not.toHaveBeenCalled();
    });
  });

  describe('listAssignments', () => {
    it('should return paginated sku and material assignments', async () => {
      mockedAssignmentRepo.countAssignments.mockResolvedValue(3);
      mockedAssignmentRepo.findAssignments.mockResolvedValue({
        sku: [{ id: 1, vendorId: 1, skuId: 2, createdAt: 1785153036, updatedAt: 1785153036 } as never],
        material: [],
      });

      const result = await vendorMasterService.listAssignments({ page: 1, limit: 10, vendor_id: 1 });

      expect(result.sku).toHaveLength(1);
      expect(result.pagination.total_records).toBe(3);
    });
  });

  describe('listActiveSkuAssignments', () => {
    it('should return active assigned skus for vendor', async () => {
      mockedAssignmentRepo.findExistingVendorIds.mockResolvedValue([1]);
      mockedAssignmentRepo.findActiveAssignedSkusByVendorId.mockResolvedValue([
        { id: 2, name: 'SKU 2' },
      ]);

      const result = await vendorMasterService.listActiveSkuAssignments(1);

      expect(result).toEqual({
        vendor_id: 1,
        sku: [{ id: 2, name: 'SKU 2' }],
      });
    });

    it('should throw when vendor does not exist', async () => {
      mockedAssignmentRepo.findExistingVendorIds.mockResolvedValue([]);

      await expect(vendorMasterService.listActiveSkuAssignments(99)).rejects.toBeInstanceOf(
        NotFoundException
      );
    });
  });

  describe('listActiveMaterialAssignments', () => {
    it('should return active assigned materials for vendor', async () => {
      mockedAssignmentRepo.findExistingVendorIds.mockResolvedValue([1]);
      mockedAssignmentRepo.findActiveAssignedMaterialsByVendorId.mockResolvedValue([
        { id: 3, name: 'Material 3' },
      ]);

      const result = await vendorMasterService.listActiveMaterialAssignments(1);

      expect(result).toEqual({
        vendor_id: 1,
        material: [{ id: 3, name: 'Material 3' }],
      });
    });
  });

  describe('updateAssignments', () => {
    const payload = {
      sku: [{ vendor_id: 1, sku_id: 2 }],
      material: [{ vendor_id: 1, material_id: 3 }],
    };

    beforeEach(() => {
      mockedAssignmentRepo.findExistingVendorIds.mockResolvedValue([1]);
      mockedAssignmentRepo.findExistingSkuIds.mockResolvedValue([2]);
      mockedAssignmentRepo.findExistingMaterialIds.mockResolvedValue([3]);
      mockedAssignmentRepo.findAssignmentsByVendorIds.mockResolvedValue({ sku: [], material: [] });
    });

    it('should submit assignment update for approval when pending', async () => {
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: false,
        approvalRequestId: 12,
        requestNo: 'APR-12',
        status: 'PENDING',
      } as never);

      const result = await vendorMasterService.updateAssignments(payload, actor as never);

      expect(result.kind).toBe('pending');
      expect(mockedOrchestrator.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          entityType: 'VENDOR_ASSIGNMENT',
          action: 'UPDATE',
          proposedData: payload,
        })
      );
    });
  });

  describe('approveAssignmentRequest', () => {
    it('should approve only vendor assignment requests', async () => {
      mockedApprovalRepo.findById.mockResolvedValue({
        entityType: ApprovalEntityType.VENDOR_ASSIGNMENT,
      } as never);
      mockedOrchestrator.approve.mockResolvedValue({ id: 1 } as never);

      await vendorMasterService.approveAssignmentRequest(5, actor as never, 'ok');

      expect(mockedOrchestrator.approve).toHaveBeenCalledWith(5, actor, 'ok');
    });

    it('should reject non-assignment approval requests', async () => {
      mockedApprovalRepo.findById.mockResolvedValue({
        entityType: ApprovalEntityType.VENDOR_MASTER,
      } as never);

      await expect(
        vendorMasterService.approveAssignmentRequest(5, actor as never)
      ).rejects.toThrow('This approval request is not for a vendor assignment');
    });
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      const result = await vendorMasterService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = {
        id: 1,
        name: 'Sample',
        description: null,
        phone1: '9876543210',
        phone2: '9876543210',
        email: 'vendor@example.com',
        addess: 'Address',
        note: 'Note',
      };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await vendorMasterService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);
      expect(result).toEqual(record);
    });
  });
});
