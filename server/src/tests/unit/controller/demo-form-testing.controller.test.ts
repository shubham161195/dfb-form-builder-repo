
jest.mock('@services/demo-form-testing.service', () => ({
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

import demoFormTestingController from '@controllers/demo-form-testing.controller';
import demoFormTestingService from '@services/demo-form-testing.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = demoFormTestingService as jest.Mocked<typeof demoFormTestingService>;

describe('DemoFormTestingController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    name: 'Sample',
    multi_select: 'Sample',
    multi_images: 'Sample',
    menu_items: 'Sample',
    state_id: 1,
    district_id: 1,
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated demoFormTestings', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await demoFormTestingController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await demoFormTestingController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should return conflict when name exists', async () => {
      mockedService.isNameExists.mockResolvedValue(true);

      await demoFormTestingController.create(
        mockRequest({
          body: { name: 'Sample',
          multi_select: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
      expect(mockedService.create).not.toHaveBeenCalled();
    });


    it('should create demoFormTesting successfully', async () => {

      mockedService.isNameExists.mockResolvedValue(false);

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await demoFormTestingController.create(
        mockRequest({
          body: { name: 'Sample',
          multi_select: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when demoFormTesting does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await demoFormTestingController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when demoFormTesting does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await demoFormTestingController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
