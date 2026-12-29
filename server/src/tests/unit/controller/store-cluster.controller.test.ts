
jest.mock('@services/store-cluster.service', () => ({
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

import storeClusterController from '@controllers/store-cluster.controller';
import storeClusterService from '@services/store-cluster.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = storeClusterService as jest.Mocked<typeof storeClusterService>;

describe('StoreClusterController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    cluster_name: 'Sample',
    cluster_id: 'Sample',
    store_name: 'Sample',
    pricing_group: 'Sample',
    menu_mapping: 'Sample',
    cluster_state: 'Sample',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated storeClusters', async () => {
      const result = {
        data: [mockRecord],
        pendingByEntityId: new Map(),
        pendingCreates: [],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await storeClusterController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await storeClusterController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should create storeCluster successfully', async () => {

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await storeClusterController.create(
        mockRequest({
          body: { cluster_name: 'Sample',
          cluster_id: 'Sample' },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalled();
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when storeCluster does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await storeClusterController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when storeCluster does not exist', async () => {
      mockedService.delete.mockResolvedValue(false);

      await storeClusterController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });
});
