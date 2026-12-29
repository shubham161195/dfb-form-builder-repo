
jest.mock('@services/shift-roster.service', () => ({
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

import shiftRosterController from '@controllers/shift-roster.controller';
import shiftRosterService from '@services/shift-roster.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = shiftRosterService as jest.Mocked<typeof shiftRosterService>;

describe('ShiftRosterController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    staff_name: 'Sample',
    shift_day: 'Sample',
    shift_date: 'Sample',
    start_time: 'Sample',
    end_time: 'Sample',
    store_name: 'Sample',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated shiftRosters', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await shiftRosterController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await shiftRosterController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should create shiftRoster successfully', async () => {

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await shiftRosterController.create(
        mockRequest({
          body: { staff_name: 'Sample',
          shift_day: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when shiftRoster does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await shiftRosterController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when shiftRoster does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await shiftRosterController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
