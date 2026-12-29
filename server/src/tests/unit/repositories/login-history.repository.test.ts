const createMock = jest.fn();
const findManyMock = jest.fn();
const countMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    loginHistory: {
      create: createMock,
      findMany: findManyMock,
      count: countMock,
    },
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

jest.mock('@application/helpers/date.helper', () => ({
  unixTimestamp: jest.fn(() => 1785229987),
}));

import loginHistoryRepository from '@repositories/login-history.repository';
import { LoginStatus } from '@application/databases/prisma/sqlite-enums';

describe('LoginHistoryRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates a login history row with nullables coerced to null', async () => {
      const created = {
        id: 1,
        userId: null,
        loginTime: 1785229987,
        status: LoginStatus.FAILED,
        loginDevice: null,
      };
      createMock.mockResolvedValue(created);

      const result = await loginHistoryRepository.create({
        status: LoginStatus.FAILED,
      });

      expect(createMock).toHaveBeenCalledWith({
        data: {
          userId: null,
          status: LoginStatus.FAILED,
          loginDevice: null,
          loginTime: 1785229987,
        },
      });
      expect(result).toEqual(created);
    });

    it('creates a SUCCESS row with userId and loginDevice', async () => {
      createMock.mockResolvedValue({ id: 2 });

      await loginHistoryRepository.create({
        userId: 5,
        status: LoginStatus.SUCCESS,
        loginDevice: 'Docker-Test-Chrome/1.0',
      });

      expect(createMock).toHaveBeenCalledWith({
        data: {
          userId: 5,
          status: LoginStatus.SUCCESS,
          loginDevice: 'Docker-Test-Chrome/1.0',
          loginTime: 1785229987,
        },
      });
    });

    it('logs and rethrows when create fails', async () => {
      const { logger } = require('@config/logger');
      createMock.mockRejectedValue(new Error('db down'));

      await expect(
        loginHistoryRepository.create({ status: LoginStatus.SUCCESS, userId: 1 })
      ).rejects.toThrow('db down');

      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('findWithPagination', () => {
    it('returns paginated rows newest first with user include', async () => {
      const rows = [
        {
          id: 2,
          userId: 1,
          loginTime: 1785233587,
          status: LoginStatus.SUCCESS,
          loginDevice: 'ua',
          user: { id: 1, name: 'Admin', email: 'admin@example.com' },
        },
      ];
      findManyMock.mockResolvedValue(rows);
      countMock.mockResolvedValue(1);

      const result = await loginHistoryRepository.findWithPagination(1, 10);

      expect(findManyMock).toHaveBeenCalledWith({
        where: {},
        skip: 0,
        take: 10,
        orderBy: { loginTime: 'desc' },
        include: { user: { select: { id: true, name: true, email: true } } },
      });
      expect(countMock).toHaveBeenCalledWith({ where: {} });
      expect(result).toEqual({
        data: rows,
        total: 1,
        page: 1,
        limit: 10,
        pages: 1,
      });
    });

    it('applies userId, status, and date-range filters with correct skip', async () => {
      findManyMock.mockResolvedValue([]);
      countMock.mockResolvedValue(0);

      const from = 1782864000;
      const to = 1785542399;

      await loginHistoryRepository.findWithPagination(2, 5, {
        userId: 3,
        status: LoginStatus.FAILED,
        from,
        to,
      });

      expect(findManyMock).toHaveBeenCalledWith({
        where: {
          userId: 3,
          status: LoginStatus.FAILED,
          loginTime: { gte: from, lte: to },
        },
        skip: 5,
        take: 5,
        orderBy: { loginTime: 'desc' },
        include: { user: { select: { id: true, name: true, email: true } } },
      });
    });

    it('logs and rethrows when findMany fails', async () => {
      const { logger } = require('@config/logger');
      findManyMock.mockRejectedValue(new Error('query failed'));
      countMock.mockResolvedValue(0);

      await expect(loginHistoryRepository.findWithPagination(1, 10)).rejects.toThrow(
        'query failed'
      );
      expect(logger.error).toHaveBeenCalled();
    });
  });
});
