
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    ProductSkuStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/product-sku.repository', () => ({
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

import productSkuService from '@services/product-sku.service';
import productSkuRepository from '@repositories/product-sku.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';

const mockedRepo = productSkuRepository as jest.Mocked<typeof productSkuRepository>;
const mockedOrchestrator = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;
const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('ProductSkuService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a productSku', async () => {
      const record = { id: 1, sku_name: 'Sample', sku_id: 'Sample', category: 'Sample', details: 'Sample', start_date: 'Sample', end_date: 'Sample', size_variant: 'Sample', recipe_name: 'Sample', base_price: 'Sample', store_availability: 'Sample' };
      mockedRepo.create.mockResolvedValue(record as never);
      mockedRepo.findByIdUnscoped.mockResolvedValue(record as never);
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 1,
        requestNo: 'APR-0',
        entityId: 1,
        status: 'APPROVED',
      } as never);

      const result = await productSkuService.create(
        { sku_name: 'Sample', sku_id: 'Sample' },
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

      const result = await productSkuService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, sku_name: 'Sample', sku_id: 'Sample', category: 'Sample', details: 'Sample', start_date: 'Sample', end_date: 'Sample', size_variant: 'Sample', recipe_name: 'Sample', base_price: 'Sample', store_availability: 'Sample' };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await productSkuService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });


});
