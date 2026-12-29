
jest.mock('@services/ro-ownership-type.service', () => ({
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

import roOwnershipTypeController from '@controllers/ro-ownership-type.controller';
import roOwnershipTypeService from '@services/ro-ownership-type.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = roOwnershipTypeService as jest.Mocked<typeof roOwnershipTypeService>;

describe('RoOwnershipTypeController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    name: 'Sample',
    status: 'ACTIVE',
    createdAt: 1785153036,
    updatedAt: 1785153036,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated ro_ownership-types', async () => {
      const result = {
        data: [mockRecord],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await roOwnershipTypeController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await roOwnershipTypeController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should return conflict when name exists', async () => {
      mockedService.isNameExists.mockResolvedValue(true);

      await roOwnershipTypeController.create(
        mockRequest({
          body: { name: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
      expect(mockedService.create).not.toHaveBeenCalled();
    });


    it('should create ro_ownership-type successfully', async () => {

      mockedService.isNameExists.mockResolvedValue(false);

      mockedService.create.mockResolvedValue(mockRecord as never);

      await roOwnershipTypeController.create(
        mockRequest({
          body: { name: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when ro_ownership-type does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await roOwnershipTypeController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when ro_ownership-type does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await roOwnershipTypeController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
