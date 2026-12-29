const findManyMock = jest.fn();
const countMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    role: {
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

import roleRepository from '@repositories/role.repository';

describe('RoleRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('paginate', () => {
    it('should return paginated roles', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const result = await roleRepository.paginate(1, 10);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });
});
