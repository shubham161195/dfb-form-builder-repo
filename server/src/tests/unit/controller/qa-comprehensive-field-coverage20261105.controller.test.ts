
jest.mock('@services/qa-comprehensive-field-coverage20261105.service', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),



  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import { Response } from 'express';

import qaComprehensiveFieldCoverage20261105Controller from '@controllers/qa-comprehensive-field-coverage20261105.controller';
import qaComprehensiveFieldCoverage20261105Service from '@services/qa-comprehensive-field-coverage20261105.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = qaComprehensiveFieldCoverage20261105Service as jest.Mocked<typeof qaComprehensiveFieldCoverage20261105Service>;

describe('QaComprehensiveFieldCoverage20261105Controller', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    state: 1,
    district: 1,
    city: 1,
    full_name: 'Sample',
    contact_method: 'Sample',
    file_upload: 'Sample',
    theme_color: 'Sample',
    start_date: 'Sample',
    appointment: 'Sample',
    email_address: 'Sample',
    internal_token: 'Sample',
    billing_month: 'Sample',
    age: 'Sample',
    account_password: 'Sample',
    satisfaction: 'Sample',
    search_term: 'Sample',
    telephone: 'Sample',
    preferred_time: 'Sample',
    website: 'Sample',
    reporting_week: 'Sample',
    interests: 'Sample',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated qaComprehensiveFieldCoverage20261105s', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await qaComprehensiveFieldCoverage20261105Controller.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await qaComprehensiveFieldCoverage20261105Controller.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should create qaComprehensiveFieldCoverage20261105 successfully', async () => {

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await qaComprehensiveFieldCoverage20261105Controller.create(
        mockRequest({
          body: { state: 'Sample',
          district: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when qaComprehensiveFieldCoverage20261105 does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await qaComprehensiveFieldCoverage20261105Controller.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when qaComprehensiveFieldCoverage20261105 does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await qaComprehensiveFieldCoverage20261105Controller.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
