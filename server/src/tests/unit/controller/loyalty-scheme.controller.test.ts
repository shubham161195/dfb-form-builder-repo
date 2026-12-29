
jest.mock('@services/loyalty-scheme.service', () => ({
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

import loyaltySchemeController from '@controllers/loyalty-scheme.controller';
import loyaltySchemeService from '@services/loyalty-scheme.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = loyaltySchemeService as jest.Mocked<typeof loyaltySchemeService>;

describe('LoyaltySchemeController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    customer_name: 'Sample',
    tier_name: 'Sample',
    email: 'Sample',
    phone: 'Sample',
    loyalty_number: 'Sample',
    points_per_hundred: 1,
    spend_threshold: 1,
    offer_name: 'Sample',
    city: 'Sample',
    start_date: 'Sample',
    end_date: 'Sample',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated loyaltySchemes', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await loyaltySchemeController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await loyaltySchemeController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should create loyaltyScheme successfully', async () => {

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await loyaltySchemeController.create(
        mockRequest({
          body: { customer_name: 'Sample',
          tier_name: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when loyaltyScheme does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await loyaltySchemeController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when loyaltyScheme does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await loyaltySchemeController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
