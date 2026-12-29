import { Response } from 'express';

import loginHistoryController from '@controllers/login-history.controller';
import loginHistoryService from '@services/login-history.service';
import { LoginStatus } from '@application/databases/prisma/sqlite-enums';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/login-history.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedService = loginHistoryService as jest.Mocked<typeof loginHistoryService>;

describe('LoginHistoryController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  it('returns data and pagination on success', async () => {
    const loginTime = 1785229987;
    mockedService.findAll.mockResolvedValue({
      data: [
        {
          id: 1,
          userId: 1,
          loginTime,
          status: LoginStatus.SUCCESS,
          loginDevice: 'Docker-Test-Chrome/1.0',
          user: { id: 1, name: 'Admin', email: 'admin@example.com' },
        },
      ] as any,
      pagination: {
        page: 1,
        per_page: 10,
        total_records: 1,
        total_pages: 1,
      },
    });

    await loginHistoryController.findAll(
      mockRequest({
        query: {
          page: '1',
          per_page: '10',
          user_id: '1',
          status: 'success',
        },
        user: { userId: 1 },
      }) as any,
      res as Response
    );

    expect(mockedService.findAll).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      userId: 1,
      status: 'SUCCESS',
      from: undefined,
      to: undefined,
    });
    expect(res.sendSuccess).toHaveBeenCalledWith(
      {
        data: [
          expect.objectContaining({
            id: 1,
            user_id: 1,
            user_name: 'Admin',
            status: 'success',
            login_device: 'Docker-Test-Chrome/1.0',
          }),
        ],
        pagination: {
          page: 1,
          per_page: 10,
          total_records: 1,
          total_pages: 1,
        },
      },
      'Login history retrieved successfully'
    );
  });

  it('parses from/to query dates and defaults limit to 10', async () => {
    mockedService.findAll.mockResolvedValue({
      data: [],
      pagination: {
        page: 1,
        per_page: 10,
        total_records: 0,
        total_pages: 0,
      },
    });

    await loginHistoryController.findAll(
      mockRequest({
        query: {
          page: '1',
          from: '2026-07-01T00:00:00.000Z',
          to: '2026-07-31T23:59:59.000Z',
          status: 'failed',
        },
      }) as any,
      res as Response
    );

    expect(mockedService.findAll).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      userId: undefined,
      status: 'FAILED',
      from: 1782864000,
      to: 1785542399,
    });
  });

  it('returns 500 when service throws', async () => {
    mockedService.findAll.mockRejectedValue(new Error('boom'));

    await loginHistoryController.findAll(
      mockRequest({ query: { page: '1' } }) as any,
      res as Response
    );

    expect(res.sendServerError).toHaveBeenCalledWith('boom');
  });
});
