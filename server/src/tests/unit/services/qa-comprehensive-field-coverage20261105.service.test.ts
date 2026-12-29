
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    QaComprehensiveFieldCoverage20261105Status: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/qa-comprehensive-field-coverage20261105.repository', () => ({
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

import qaComprehensiveFieldCoverage20261105Service from '@services/qa-comprehensive-field-coverage20261105.service';
import qaComprehensiveFieldCoverage20261105Repository from '@repositories/qa-comprehensive-field-coverage20261105.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';

const mockedRepo = qaComprehensiveFieldCoverage20261105Repository as jest.Mocked<typeof qaComprehensiveFieldCoverage20261105Repository>;
const mockedOrchestrator = approvalOrchestratorService as jest.Mocked<
  typeof approvalOrchestratorService
>;
const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };

describe('QaComprehensiveFieldCoverage20261105Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a qaComprehensiveFieldCoverage20261105', async () => {
      const record = { id: 1, state: 'Sample', district: 'Sample', city: 'Sample', full_name: 'Sample', contact_method: 'Sample', file_upload: 'Sample', theme_color: 'Sample', start_date: 'Sample', appointment: 'Sample', email_address: 'Sample', internal_token: 'Sample', billing_month: 'Sample', age: 'Sample', account_password: 'Sample', satisfaction: 'Sample', search_term: 'Sample', telephone: 'Sample', preferred_time: 'Sample', website: 'Sample', reporting_week: 'Sample', interests: 'Sample' };
      mockedRepo.create.mockResolvedValue(record as never);
      mockedRepo.findByIdUnscoped.mockResolvedValue(record as never);
      mockedOrchestrator.submit.mockResolvedValue({
        autoApproved: true,
        approvalRequestId: 1,
        requestNo: 'APR-0',
        entityId: 1,
        status: 'APPROVED',
      } as never);

      const result = await qaComprehensiveFieldCoverage20261105Service.create(
        { state: 'Sample', district: 'Sample' },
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

      const result = await qaComprehensiveFieldCoverage20261105Service.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total_records).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, state: 'Sample', district: 'Sample', city: 'Sample', full_name: 'Sample', contact_method: 'Sample', file_upload: 'Sample', theme_color: 'Sample', start_date: 'Sample', appointment: 'Sample', email_address: 'Sample', internal_token: 'Sample', billing_month: 'Sample', age: 'Sample', account_password: 'Sample', satisfaction: 'Sample', search_term: 'Sample', telephone: 'Sample', preferred_time: 'Sample', website: 'Sample', reporting_week: 'Sample', interests: 'Sample' };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await qaComprehensiveFieldCoverage20261105Service.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });


});
