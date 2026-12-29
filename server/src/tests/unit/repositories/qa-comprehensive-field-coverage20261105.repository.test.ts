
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
    qaComprehensiveFieldCoverage20261105: {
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

import qaComprehensiveFieldCoverage20261105Repository from '@repositories/qa-comprehensive-field-coverage20261105.repository';

describe('QaComprehensiveFieldCoverage20261105Repository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.exists.mockResolvedValue(true);
    mockStorage.download.mockResolvedValue({
      body: Buffer.from(
        JSON.stringify({ module: 'qaComprehensiveFieldCoverage20261105', searchFields: ["fullName","contactMethod","fileUpload","themeColor","startDate","appointment","emailAddress","internalToken","billingMonth","accountPassword","searchTerm","telephone","preferredTime","website","reportingWeek"] })
      ),
    });
  });

  describe('findWithPagination', () => {
    it('should return paginated qaComprehensiveFieldCoverage20261105s', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await qaComprehensiveFieldCoverage20261105Repository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter from JSON config', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await qaComprehensiveFieldCoverage20261105Repository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(mockStorage.download).toHaveBeenCalledWith('search/qaComprehensiveFieldCoverage20261105-search.json');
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
