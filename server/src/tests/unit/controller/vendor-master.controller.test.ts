
jest.mock('@services/vendor-master.service', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),


    isNameExists: jest.fn(),


  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import { Response } from 'express';

import vendorMasterController from '@controllers/vendor-master.controller';
import vendorMasterService from '@services/vendor-master.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = vendorMasterService as jest.Mocked<typeof vendorMasterService>;

describe('VendorMasterController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    name: 'Sample',
    description: null,
    phone1: '9876543210',
    phone2: '9876543210',
    email: 'Sample',
    addess: 'Sample',
    Note: 'Sample',
    status: 'ACTIVE',
    createdAt: 1785153036,
    updatedAt: 1785153036,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated vendor_masters', async () => {
      const result = {
        data: [mockRecord],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await vendorMasterController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await vendorMasterController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should return conflict when name exists', async () => {
      mockedService.isNameExists.mockResolvedValue(true);

      await vendorMasterController.create(
        mockRequest({
          body: { name: 'Sample',
          phone1: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
      expect(mockedService.create).not.toHaveBeenCalled();
    });


    it('should create vendor_master successfully', async () => {

      mockedService.isNameExists.mockResolvedValue(false);

      mockedService.create.mockResolvedValue(mockRecord as never);

      await vendorMasterController.create(
        mockRequest({
          body: { name: 'Sample',
          phone1: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when vendor_master does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await vendorMasterController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when vendor_master does not exist', async () => {
      mockedService.delete.mockResolvedValue(null);

      await vendorMasterController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
