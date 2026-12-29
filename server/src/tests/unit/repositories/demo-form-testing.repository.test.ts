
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
    demoFormTesting: {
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

import demoFormTestingRepository from '@repositories/demo-form-testing.repository';

describe('DemoFormTestingRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.exists.mockResolvedValue(true);
    mockStorage.download.mockResolvedValue({
      body: Buffer.from(
        JSON.stringify({ module: 'demoFormTesting', searchFields: ["name"] })
      ),
    });
  });

  describe('findWithPagination', () => {
    it('should return paginated demoFormTestings', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await demoFormTestingRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter from JSON config', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await demoFormTestingRepository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(mockStorage.download).toHaveBeenCalledWith('search/demoFormTesting-search.json');
      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        })
      );
    });
  });



  describe('nameExists', () => {
    it('should return true when demoFormTesting name exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(demoFormTestingRepository.nameExists('Sample')).resolves.toBe(true);
    });
  });

});
