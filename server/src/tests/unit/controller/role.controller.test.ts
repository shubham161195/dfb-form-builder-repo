import { Response } from 'express';

import roleController from '@controllers/role.controller';
import roleService from '@services/role.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/role.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedService = roleService as jest.Mocked<typeof roleService>;

describe('RoleController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated roles', async () => {
      mockedService.findAll.mockResolvedValue({
        data: [],
        pagination: { total_records: 0, page: 1, per_page: 10, total_pages: 0 },
        pendingByEntityId: new Map(),
        pendingCreates: [],
      } as any);

      await roleController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as any,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });
  });
});
