
jest.mock('@services/sku-master.service', () => ({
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

import skuMasterController from '@controllers/sku-master.controller';
import skuMasterService from '@services/sku-master.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

const mockedService = skuMasterService as jest.Mocked<typeof skuMasterService>;

describe('SkuMasterController', () => {
  let res: ReturnType<typeof mockResponse>;

  const mockRecord = {
    id: 1,
    name: 'Sample',
    default_recipe_id: null,
    description: null,
    image_id1: 1,
    image_id2: 2,
    image_id3: 3,
    sku_type: 'Sample',
    status: 'ACTIVE',
    createdAt: 1785153036,
    updatedAt: 1785153036,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated skus', async () => {
      const result = {
        data: [mockRecord],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
        pendingByEntityId: new Map(),
        pendingCreates: [],
      };
      mockedService.findAll.mockResolvedValue(result as never);

      await skuMasterController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('DB error'));

      await skuMasterController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalledWith('DB error');
    });
  });

  describe('create', () => {

    it('should return conflict when name exists', async () => {
      mockedService.isNameExists.mockResolvedValue(true);

      await skuMasterController.create(
        mockRequest({
          body: { name: 'Sample',
          image_id1: 1 },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(res.sendConflict).toHaveBeenCalled();
      expect(mockedService.create).not.toHaveBeenCalled();
    });


    it('should create sku successfully', async () => {

      mockedService.isNameExists.mockResolvedValue(false);

      mockedService.create.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await skuMasterController.create(
        mockRequest({
          body: {
            name: 'Sample',
            image_id1: 1,
            image_id2: 2,
            image_id3: 3,
            version: 'v1',
            recipe_name: 'Base recipe',
            recipe_preparation: 'Mix ingredients',
          },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          version: 'v1',
          recipe_name: 'Base recipe',
          recipe_preparation: 'Mix ingredients',
          image_id1: 1,
          image_id2: 2,
          image_id3: 3,
        }),
        expect.any(Object)
      );
      expect(res.sendCreated).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('should return not found when sku does not exist', async () => {
      mockedService.findById.mockResolvedValue(null);

      await skuMasterController.findById(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should return not found when sku does not exist', async () => {
      mockedService.delete.mockResolvedValue(null);

      await skuMasterController.delete(
        mockRequest({ params: { id: '99' }, user: { userId: 1 } }) as never,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('passes recipe fields to the service', async () => {
      mockedService.update.mockResolvedValue({ kind: 'applied', data: mockRecord } as never);

      await skuMasterController.update(
        mockRequest({
          params: { id: '1' },
          body: {
            recipe_id: 12,
            version: 'v2',
            recipe_name: 'Updated recipe',
            recipe_preparation: 'Bake for 20 minutes',
            recipe_status: 'inactive',
            image_id1: 10,
          },
          user: { userId: 1 },
        }) as never,
        res as Response
      );

      expect(mockedService.update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          recipe_id: 12,
          version: 'v2',
          recipe_name: 'Updated recipe',
          recipe_preparation: 'Bake for 20 minutes',
          recipe_status: 'inactive',
          image_id1: 10,
        }),
        expect.any(Object)
      );
    });
  });
});
