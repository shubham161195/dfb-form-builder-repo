import loginHistoryService from '@services/login-history.service';
import loginHistoryRepository from '@repositories/login-history.repository';
import { LoginStatus } from '@application/databases/prisma/sqlite-enums';

jest.mock('@repositories/login-history.repository', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findWithPagination: jest.fn(),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRepo = loginHistoryRepository as jest.Mocked<typeof loginHistoryRepository>;

describe('LoginHistoryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('record', () => {
    it('delegates to repository create', async () => {
      mockedRepo.create.mockResolvedValue({ id: 1 } as any);

      await loginHistoryService.record({
        userId: 1,
        status: LoginStatus.SUCCESS,
        loginDevice: 'Chrome',
      });

      expect(mockedRepo.create).toHaveBeenCalledWith({
        userId: 1,
        status: LoginStatus.SUCCESS,
        loginDevice: 'Chrome',
      });
    });

    it('swallows repository errors so auth is never broken', async () => {
      const { logger } = require('@config/logger');
      mockedRepo.create.mockRejectedValue(new Error('db down'));

      await expect(
        loginHistoryService.record({
          userId: null,
          status: LoginStatus.FAILED,
          loginDevice: null,
        })
      ).resolves.toBeUndefined();

      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('maps repository pagination into the API envelope', async () => {
      const rows = [
        {
          id: 1,
          userId: 1,
          loginTime: 1785229987,
          status: LoginStatus.SUCCESS,
          loginDevice: 'ua',
          user: { id: 1, name: 'Admin', email: 'admin@example.com' },
        },
      ];
      mockedRepo.findWithPagination.mockResolvedValue({
        data: rows,
        total: 1,
        page: 1,
        limit: 10,
        pages: 1,
      });

      const result = await loginHistoryService.findAll({
        page: 1,
        limit: 10,
        userId: 1,
        status: LoginStatus.SUCCESS,
      });

      expect(mockedRepo.findWithPagination).toHaveBeenCalledWith(1, 10, {
        userId: 1,
        status: LoginStatus.SUCCESS,
        from: undefined,
        to: undefined,
      });
      expect(result).toEqual({
        data: rows,
        pagination: {
          page: 1,
          per_page: 10,
          total_records: 1,
          total_pages: 1,
        },
      });
    });

    it('forwards date-range filters to the repository', async () => {
      mockedRepo.findWithPagination.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        pages: 0,
      });

      const from = 1782864000;
      const to = 1785542399;

      await loginHistoryService.findAll({
        page: 1,
        limit: 20,
        from,
        to,
      });

      expect(mockedRepo.findWithPagination).toHaveBeenCalledWith(1, 20, {
        userId: undefined,
        status: undefined,
        from,
        to,
      });
    });
  });
});
