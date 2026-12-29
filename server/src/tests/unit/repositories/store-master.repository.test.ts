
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
    storeMaster: {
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

import storeMasterRepository from '@repositories/store-master.repository';

describe('StoreMasterRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.exists.mockResolvedValue(true);
    mockStorage.download.mockResolvedValue({
      body: Buffer.from(
        JSON.stringify({ module: 'storeMaster', searchFields: ["storeType","storeName","storeOwnerName","blCode","email","phone","timeZone","storeFormat","openingTime","closingTime","gstNumber","fssaiNumber","fssaiDocument","pincode","state","district","city","address","pricingGroup","loyaltyEligibility","centralSupplier","localInventoryList","deactivationDocument"] })
      ),
    });
  });

  describe('findWithPagination', () => {
    it('should return paginated storeMasters', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await storeMasterRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter from JSON config', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await storeMasterRepository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(mockStorage.download).toHaveBeenCalledWith('search/storeMaster-search.json');
      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        })
      );
    });
  });


  describe('codeExists', () => {
    it('should return true when storeMaster code exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(storeMasterRepository.codeExists('S001')).resolves.toBe(true);
    });

    it('should return false when storeMaster code does not exist', async () => {
      findFirstMock.mockResolvedValue(null);

      await expect(storeMasterRepository.codeExists('S001')).resolves.toBe(false);
    });
  });


});
