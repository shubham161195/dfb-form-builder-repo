
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    cityMaster: {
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

import cityMasterRepository from '@repositories/city-master.repository';

describe('CityMasterRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWithPagination', () => {
    it('should return paginated cities', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await cityMasterRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(findManyMock.mock.calls[0][0].where).not.toHaveProperty('districtId');
    });

    it('should apply search filter', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await cityMasterRepository.findWithPagination(1, 10, {
        search: 'sample',
      });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        })
      );
    });

    it('should filter cities by district for cascading selects', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await cityMasterRepository.findActive(1, 100, { districtId: 12 });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ districtId: 12 }),
        })
      );
    });
  });



  describe('nameExists', () => {
    it('should return true when city name exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(cityMasterRepository.nameExists('Sample')).resolves.toBe(true);
    });
  });

});
