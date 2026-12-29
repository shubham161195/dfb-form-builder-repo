
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    StoreDeviceStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/store-device.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
    findById: jest.fn(),
    findByIdUnscoped: jest.fn(),

    update: jest.fn(),
    softDelete: jest.fn(),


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

import storeDeviceService from '@services/store-device.service';
import storeDeviceRepository from '@repositories/store-device.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';

const mockedRepo = storeDeviceRepository as jest.Mocked<typeof storeDeviceRepository>;
const mockedOrchestrator = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;
const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('StoreDeviceService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a storeDevice', async () => {
      const record = { id: 1, device_type: 'Sample', device_id: 'Sample', serial_number: 'Sample', model_name: 'Sample', device_status: 'Sample', store_name: 'Sample', install_date: 'Sample', warranty_until: 'Sample', ownership: 'Sample' };
      mockedRepo.create.mockResolvedValue(record as never);
      mockedRepo.findByIdUnscoped.mockResolvedValue(record as never);
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 1,
        requestNo: 'APR-0',
        entityId: 1,
        status: 'APPROVED',
      } as never);

      const result = await storeDeviceService.create(
        { device_type: 'Sample', device_id: 'Sample' },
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

      const result = await storeDeviceService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, device_type: 'Sample', device_id: 'Sample', serial_number: 'Sample', model_name: 'Sample', device_status: 'Sample', store_name: 'Sample', install_date: 'Sample', warranty_until: 'Sample', ownership: 'Sample' };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await storeDeviceService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });


});
