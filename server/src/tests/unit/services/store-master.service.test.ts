
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    StoreMasterStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/store-master.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
    findById: jest.fn(),
    findByIdUnscoped: jest.fn(),

    update: jest.fn(),
    softDelete: jest.fn(),

    codeExists: jest.fn(),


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

import storeMasterService from '@services/store-master.service';
import storeMasterRepository from '@repositories/store-master.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';

const mockedRepo = storeMasterRepository as jest.Mocked<typeof storeMasterRepository>;
const mockedOrchestrator = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;
const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('StoreMasterService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a storeMaster', async () => {
      const record = { id: 1, store_type: 'Sample', store_id: 'ST001', store_name: 'Sample', store_owner_name: 'Sample', bl_code: 'S001', email: 'Sample', phone: 'Sample', time_zone: 'Sample', store_format: 'Sample', opening_time: 'Sample', closing_time: 'Sample', gst_number: 'Sample', fssai_number: 'Sample', fssai_document: 'Sample', compliance_documents: 'Sample', pincode: 'S001', state: 'Sample', district: 'Sample', city: 'Sample', address: 'Sample', pricing_group: 'Sample', loyalty_eligibility: 'Sample', allowed_devices: 'Sample', central_supplier: 'Sample', local_inventory_list: 'Sample', deactivation_document: 'Sample' };
      mockedRepo.create.mockResolvedValue(record as never);
      mockedRepo.findByIdUnscoped.mockResolvedValue(record as never);
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 1,
        requestNo: 'APR-0',
        entityId: 1,
        status: 'APPROVED',
      } as never);

      const result = await storeMasterService.create(
        { store_type: 'Sample', store_name: 'Sample' },
        actor as never
      );

      expect(mockedOrchestrator.submit).toHaveBeenCalled();
      expect(result).toEqual({
        kind: 'applied',
        data: record,
        approvalRequestId: 1,
        requestNo: 'APR-0',
      });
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

      const result = await storeMasterService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, store_type: 'Sample', store_id: 'ST001', store_name: 'Sample', store_owner_name: 'Sample', bl_code: 'S001', email: 'Sample', phone: 'Sample', time_zone: 'Sample', store_format: 'Sample', opening_time: 'Sample', closing_time: 'Sample', gst_number: 'Sample', fssai_number: 'Sample', fssai_document: 'Sample', compliance_documents: 'Sample', pincode: 'S001', state: 'Sample', district: 'Sample', city: 'Sample', address: 'Sample', pricing_group: 'Sample', loyalty_eligibility: 'Sample', allowed_devices: 'Sample', central_supplier: 'Sample', local_inventory_list: 'Sample', deactivation_document: 'Sample' };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await storeMasterService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });


  describe('isCodeExists', () => {
    it('should return true when code exists', async () => {
      mockedRepo.codeExists.mockResolvedValue(true);
      await expect(storeMasterService.isCodeExists('S001')).resolves.toBe(true);
    });

    it('should return false when code does not exist', async () => {
      mockedRepo.codeExists.mockResolvedValue(false);
      await expect(storeMasterService.isCodeExists('S001')).resolves.toBe(false);
    });
  });


});
