
jest.mock('@services/district-master.service', () => ({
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

import districtMasterController from '@controllers/district-master.controller';
import districtMasterService from '@services/district-master.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = districtMasterService as jest.Mocked<typeof districtMasterService>;

describe('DistrictMasterController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    district_name: 'Sample',
    state_id: 1,
    status: 'ACTIVE',
    createdAt: 1785153036,
    updatedAt: 1785153036,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated districts', async () => {
      const result = {
        data: [mockRecord],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await districtMasterController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await districtMasterController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should create district successfully', async () => {

      mockedService.create.mockResolvedValue(mockRecord as never);

      await districtMasterController.create(
        mockRequest({
          body: { district_name: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when district does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await districtMasterController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when district does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await districtMasterController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
