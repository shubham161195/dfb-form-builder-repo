
jest.mock('@services/store-device.service', () => ({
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

import storeDeviceController from '@controllers/store-device.controller';
import storeDeviceService from '@services/store-device.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = storeDeviceService as jest.Mocked<typeof storeDeviceService>;

describe('StoreDeviceController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    device_type: 'Sample',
    device_id: 'Sample',
    serial_number: 'Sample',
    model_name: 'Sample',
    device_status: 'Sample',
    store_name: 'Sample',
    install_date: 'Sample',
    warranty_until: 'Sample',
    ownership: 'Sample',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated storeDevices', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await storeDeviceController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await storeDeviceController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should create storeDevice successfully', async () => {

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await storeDeviceController.create(
        mockRequest({
          body: { device_type: 'Sample',
          device_id: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when storeDevice does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await storeDeviceController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when storeDevice does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await storeDeviceController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
