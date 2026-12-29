
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    roTypes: {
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

import roTypesRepository from '@repositories/ro-types.repository';

describe('RoTypesRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWithPagination', () => {
    it('should return paginated ro_types', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await roTypesRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await roTypesRepository.findWithPagination(1, 10, {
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
  });



  describe('nameExists', () => {
    it('should return true when ro_types name exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(roTypesRepository.nameExists('Sample')).resolves.toBe(true);
    });
  });

});
