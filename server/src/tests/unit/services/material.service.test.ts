
jest.mock('@prisma/client', () => {
  const actual = jest.requireActual('@prisma/client');
  return {
    ...actual,
    MaterialStatus: {
      ACTIVE: 'ACTIVE',
      INACTIVE: 'INACTIVE',
    },
  };
});

jest.mock('@repositories/material.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
    findById: jest.fn(),

    update: jest.fn(),
    softDelete: jest.fn(),


    nameExists: jest.fn(),

  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import materialService from '@services/material.service';
import materialRepository from '@repositories/material.repository';

const mockedRepo = materialRepository as jest.Mocked<typeof materialRepository>;

describe('MaterialService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a material', async () => {
      const record = { id: 1, name: 'Sample', image_id: null };
      mockedRepo.create.mockResolvedValue(record as never);

      const result = await materialService.create({ name: 'Sample' }, 1);

      expect(mockedRepo.create).toHaveBeenCalled();
      expect(result).toEqual(record);
    });
  });

  describe('findAll', () => {
    it('should return paginated results', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        pages: 0,
      });

      const result = await materialService.findAll({ page: 1, limit: 10 });

      expect(result.pagination.total).toBe(0);
      expect(result.data).toEqual([]);
    });
  });

  describe('findById', () => {
    it('should delegate to repository', async () => {
      const record = { id: 1, name: 'Sample', image_id: null };

      mockedRepo.findById.mockResolvedValue(record as never);

      const result = await materialService.findById(1);

      expect(mockedRepo.findById).toHaveBeenCalledWith(1);

      expect(result).toEqual(record);
    });
  });



  describe('isNameExists', () => {
    it('should return true when name exists', async () => {
      mockedRepo.nameExists.mockResolvedValue(true);
      await expect(materialService.isNameExists('Sample')).resolves.toBe(true);
    });
  });

});
