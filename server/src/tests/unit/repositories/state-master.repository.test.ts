
const findManyMock = jest.fn();
const countMock = jest.fn();
const findFirstMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    stateMaster: {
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

import stateMasterRepository from '@repositories/state-master.repository';

describe('StateMasterRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findWithPagination', () => {
    it('should return paginated states', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await stateMasterRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should apply search filter', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await stateMasterRepository.findWithPagination(1, 10, {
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


  describe('codeExists', () => {
    it('should return true when state code exists', async () => {
      findFirstMock.mockResolvedValue({ id: 1 });

      await expect(stateMasterRepository.codeExists('S001')).resolves.toBe(true);
    });

    it('should return false when state code does not exist', async () => {
      findFirstMock.mockResolvedValue(null);

      await expect(stateMasterRepository.codeExists('S001')).resolves.toBe(false);
    });
  });


});
