const findManyMock = jest.fn();
const countMock = jest.fn();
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
    userMaster: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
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

import userRepository from '@repositories/user.repository';

describe('UserRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.exists.mockResolvedValue(true);
    mockStorage.download.mockResolvedValue({
      body: Buffer.from(
        JSON.stringify({ module: 'user', searchFields: ['name', 'email', 'mobile'] })
      ),
    });
  });

  describe('findWithPagination', () => {
    it('should return paginated users', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await userRepository.findWithPagination(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('builds search OR from user-search.json fields', async () => {
      mockStorage.download.mockResolvedValue({
        body: Buffer.from(JSON.stringify({ module: 'user', searchFields: ['email', 'mobile'] })),
      });
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await userRepository.findWithPagination(1, 10, { search: 'alex' });

      expect(mockStorage.download).toHaveBeenCalledWith('search/user-search.json');
      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ email: { contains: 'alex' } }, { mobile: { contains: 'alex' } }],
          }),
        })
      );
    });

    it('applies branch overlap under AND without overwriting search OR', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await userRepository.findWithPagination(1, 10, {
        search: 'alex',
        accessibleIds: [7, 8],
      });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { name: { contains: 'alex', mode: 'insensitive' } },
              { email: { contains: 'alex', mode: 'insensitive' } },
              { mobile: { contains: 'alex', mode: 'insensitive' } },
            ],
            AND: [
              {
                OR: [
                  { branchId: { in: [7, 8] } },
                  { branches: { some: { branchId: { in: [7, 8] } } } },
                ],
              },
            ],
          }),
        })
      );
    });

    it('adds id equals -1 under AND when accessibleIds is empty', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await userRepository.findWithPagination(1, 10, { accessibleIds: [] });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: [{ id: { equals: -1 } }],
          }),
        })
      );
    });

    it('does not add overlap AND filter when accessibleIds is undefined', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      await userRepository.findWithPagination(1, 10, { accessibleIds: undefined });

      const { where } = findManyMock.mock.calls[0][0];
      expect(where.AND).toBeUndefined();
    });
  });

  describe('findForExport', () => {
    it('applies branch overlap under AND', async () => {
      findManyMock.mockResolvedValue([]);

      await userRepository.findForExport({ accessibleIds: [7, 8] });

      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: [
              {
                OR: [
                  { branchId: { in: [7, 8] } },
                  { branches: { some: { branchId: { in: [7, 8] } } } },
                ],
              },
            ],
          }),
        })
      );
    });
  });
});
