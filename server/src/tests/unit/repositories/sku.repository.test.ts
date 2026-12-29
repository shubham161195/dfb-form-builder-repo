
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    skuMaster: {
      findUnique: jest.fn(),
      findFirst: findFirstMock,
      findMany: findManyMock,
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: countMock,
    },
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import skuRepository from '@repositories/sku.repository';

const SKU_READ_INCLUDE = {
  defaultRecipe: true,
  image1: {
    select: {
      id: true,
      image: true,
      status: true,
    },
  },
  image2: {
    select: {
      id: true,
      image: true,
      status: true,
    },
  },
  image3: {
    select: {
      id: true,
      image: true,
      status: true,
    },
  },
  recipes: {
    where: { deletedAt: null },
    select: {
      id: true,
      version: true,
      recipeName: true,
      recipePreparation: true,
      status: true,
    },
    orderBy: { id: 'asc' },
  },
};

describe('SkuMasterRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findById', () => {
    it('includes defaultRecipe and recipes on read', async () => {
      findFirstMock.mockResolvedValue(null);

      await skuRepository.findById(1);

      expect(findFirstMock).toHaveBeenCalledWith(
        expect.objectContaining({ include: SKU_READ_INCLUDE })
      );
    });
  });

  describe('findByIdIncludingInactive', () => {
    it('includes defaultRecipe and recipes on read', async () => {
      findFirstMock.mockResolvedValue(null);

      await skuRepository.findByIdIncludingInactive(1);

      expect(findFirstMock).toHaveBeenCalledWith(
        expect.objectContaining({ include: SKU_READ_INCLUDE })
      );
    });
  });

  describe('findWithPagination', () => {
    it('should return paginated skus', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await skuRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await skuRepository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
          include: SKU_READ_INCLUDE,
        })
      );
    });

    it('includes defaultRecipe and recipes on read', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await skuRepository.findWithPagination(1, 10);

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({ include: SKU_READ_INCLUDE })
      );
    });
  });

  describe('findForExport', () => {
    it('includes defaultRecipe and recipes on read', async () => {
      findManyMock.mockResolvedValue([]);

      await skuRepository.findForExport();

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({ include: SKU_READ_INCLUDE })
      );
    });
  });



  describe('nameExists', () => {
    it('should return true when sku name exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(skuRepository.nameExists('Sample')).resolves.toBe(true);
    });
  });

});
