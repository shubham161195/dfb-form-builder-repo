
jest.mock('@services/state-master.service', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),

    isCodeExists: jest.fn(),



  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import { Response } from 'express';

import stateMasterController from '@controllers/state-master.controller';
import stateMasterService from '@services/state-master.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = stateMasterService as jest.Mocked<typeof stateMasterService>;

describe('StateMasterController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    state_name: 'Sample',
    state_code: 'S001',
    gst_state_code: 'S001',
    status: 'ACTIVE',
    createdAt: 1785153036,
    updatedAt: 1785153036,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated states', async () => {
      const result = {
        data: [mockRecord],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await stateMasterController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await stateMasterController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should return conflict when state code exists', async () => {
      mockedService.isCodeExists.mockResolvedValue(true);

      await stateMasterController.create(
        mockRequest({
          body: { state_name: 'Sample',
          state_code: 's001' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
      expect(mockedService.create).not.toHaveBeenCalled();
    });


    it('should create state successfully', async () => {

      mockedService.isCodeExists.mockResolvedValue(false);

      mockedService.create.mockResolvedValue(mockRecord as never);

      await stateMasterController.create(
        mockRequest({
          body: { state_name: 'Sample',
          state_code: 's001' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when state does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await stateMasterController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when state does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await stateMasterController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
