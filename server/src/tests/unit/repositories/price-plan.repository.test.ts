
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();
const mockStorage = {
  exists: jest.fn(),
  download: jest.fn(),
};

jest.mock('@config/storage', () => ({
  getStorageProvider: () => mockStorage,
}));

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    pricePlan: {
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

import pricePlanRepository from '@repositories/price-plan.repository';

describe('PricePlanRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.exists.mockResolvedValue(true);
    mockStorage.download.mockResolvedValue({
      body: Buffer.from(
        JSON.stringify({ module: 'pricePlan', searchFields: ["skuName","clusterName","channel","region","storeName","startDate","endDate"] })
      ),
    });
  });

  describe('findWithPagination', () => {
    it('should return paginated pricePlans', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await pricePlanRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter from JSON config', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await pricePlanRepository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(mockStorage.download).toHaveBeenCalledWith('search/pricePlan-search.json');
      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        })
      );
    });
  });


});
