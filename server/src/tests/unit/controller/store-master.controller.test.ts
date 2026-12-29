
jest.mock('@services/store-master.service', () => ({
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

import storeMasterController from '@controllers/store-master.controller';
import storeMasterService from '@services/store-master.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = storeMasterService as jest.Mocked<typeof storeMasterService>;

describe('StoreMasterController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    store_type: 'Sample',
    store_id: 'ST001',
    store_name: 'Sample',
    store_owner_name: 'Sample',
    bl_code: 'S001',
    email: 'Sample',
    phone: 'Sample',
    time_zone: 'Sample',
    store_format: 'Sample',
    opening_time: 'Sample',
    closing_time: 'Sample',
    gst_number: 'Sample',
    fssai_number: 'Sample',
    fssai_document: 'Sample',
    compliance_documents: 'Sample',
    pincode: 'S001',
    state: 'Sample',
    district: 'Sample',
    city: 'Sample',
    address: 'Sample',
    pricing_group: 'Sample',
    loyalty_eligibility: 'Sample',
    allowed_devices: 'Sample',
    central_supplier: 'Sample',
    local_inventory_list: 'Sample',
    deactivation_document: 'Sample',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated storeMasters', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await storeMasterController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await storeMasterController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should return conflict when bl code exists', async () => {
      mockedService.isCodeExists.mockResolvedValue(true);

      await storeMasterController.create(
        mockRequest({
          body: { store_type: 'Sample',
          store_name: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
      expect(mockedService.create).not.toHaveBeenCalled();
    });


    it('should create storeMaster successfully', async () => {

      mockedService.isCodeExists.mockResolvedValue(false);

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await storeMasterController.create(
        mockRequest({
          body: { store_type: 'Sample',
          store_name: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when storeMaster does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await storeMasterController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when storeMaster does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await storeMasterController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
