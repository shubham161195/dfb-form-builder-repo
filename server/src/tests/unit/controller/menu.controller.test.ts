import { Response } from 'express';

import menuController from '@controllers/menu.controller';
import menuService from '@services/menu.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/menu.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedService = menuService as jest.Mocked<typeof menuService>;

describe('MenuController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findMenuTree', () => {
    it('should return menu tree', async () => {
      mockedService.findMenuTree.mockResolvedValue([] as any);

      await menuController.findMenuTree(
        mockRequest({ query: {}, user: { userId: 1 } }) as any,
        res as Response
      );

      expect(mockedService.findMenuTree).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated menus', async () => {
      mockedService.findAll.mockResolvedValue({
        data: [],
        pagination: { total_records: 0, page: 1, per_page: 10, total_pages: 0 },
        pendingByEntityId: new Map(),
        pendingCreates: [],
      } as any);

      await menuController.findAll(
        mockRequest({ query: { page: '1', limit: '10' }, user: { userId: 1 } }) as any,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ skipCache: false })
      );
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should bypass cache when refresh=true', async () => {
      mockedService.findAll.mockResolvedValue({
        data: [],
        pagination: { total_records: 0, page: 1, per_page: 10, total_pages: 0 },
        pendingByEntityId: new Map(),
        pendingCreates: [],
      } as any);

      await menuController.findAll(
        mockRequest({ query: { page: '1', limit: '10', refresh: 'true' }, user: { userId: 1 } }) as any,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ skipCache: true })
      );
    });
  });
});
