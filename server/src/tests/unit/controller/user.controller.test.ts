import { Response } from 'express';

import userController from '@controllers/user.controller';
import userService from '@services/user.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/user.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedService = userService as jest.Mocked<typeof userService>;

describe('UserController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('findAll', () => {
    it('should return paginated users', async () => {
      mockedService.findAll.mockResolvedValue({
        data: [],
        pagination: { total_records: 0, page: 1, per_page: 10, total_pages: 0 },
        approvalByUserId: new Map(),
        pendingCreates: [],
        approvalLookups: { roleNames: new Map(), branchNames: new Map() },
      } as any);

      await userController.findAll(
        mockRequest({
          query: { page: '1', limit: '10' },
          user: { userId: 1, email: 'admin@example.com', role: 'admin' },
        }) as any,
        res as Response
      );

      expect(mockedService.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, limit: 10 }),
        { userId: 1, email: 'admin@example.com', role: 'admin' }
      );
      expect(res.sendSuccess).toHaveBeenCalled();
    });

    it('should handle errors', async () => {
      mockedService.findAll.mockRejectedValue(new Error('Failed'));

      await userController.findAll(
        mockRequest({ query: {}, user: { userId: 1 } }) as any,
        res as Response
      );

      expect(res.sendServerError).toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('passes new API fields and actor to the service', async () => {
      mockedService.isEmailExists.mockResolvedValue(false);
      mockedService.create.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 11,
        requestNo: 'APR-2026-000011',
      });

      await userController.create(
        mockRequest({
          body: {
            name: 'New',
            email: 'new@example.com',
            password: 'secret123',
            mobile: '1111111111',
            mobile_no2: '2222222222',
            remarks: 'Test user',
            photo_id: 7,
            role_id: 2,
            shift_id: 5,
            branch_ids: [10, 11],
          },
          user: { userId: 1, email: 'admin@example.com', role: 'admin' },
        }) as any,
        res as Response
      );

      expect(mockedService.create).toHaveBeenCalledWith(
        {
          name: 'New',
          email: 'new@example.com',
          password: 'secret123',
          mobile: '1111111111',
          mobile_no2: '2222222222',
          remarks: 'Test user',
          photo_id: 7,
          role_id: 2,
          shift_id: 5,
          branch_ids: [10, 11],
        },
        { userId: 1, email: 'admin@example.com', role: 'admin' }
      );
    });

    it('returns not found when a referenced entity does not exist', async () => {
      mockedService.isEmailExists.mockResolvedValue(false);
      mockedService.create.mockRejectedValue(new Error('File with id 7 not found'));

      await userController.create(
        mockRequest({
          body: { email: 'new@example.com', photo_id: 7 },
          user: { userId: 1, email: 'admin@example.com', role: 'admin' },
        }) as any,
        res as Response
      );

      expect(res.sendNotFound).toHaveBeenCalledWith('File with id 7 not found');
      expect(res.sendServerError).not.toHaveBeenCalled();
    });
  });

  describe('not-found errors', () => {
    const request = () =>
      mockRequest({
        params: { id: '5' },
        body: {},
        user: { userId: 1, email: 'admin@example.com', role: 'admin' },
      }) as any;

    it('returns not found when scoped findById rejects for an inaccessible user', async () => {
      mockedService.findById.mockRejectedValue(new Error('User with id 5 not found'));

      await userController.findById(request(), res as Response);

      expect(res.sendNotFound).toHaveBeenCalledWith('User with id 5 not found');
      expect(res.sendServerError).not.toHaveBeenCalled();
    });

    it('returns not found when scoped update rejects for an inaccessible user', async () => {
      mockedService.update.mockRejectedValue(new Error('User with id 5 not found'));

      await userController.update(request(), res as Response);

      expect(res.sendNotFound).toHaveBeenCalledWith('User with id 5 not found');
      expect(res.sendServerError).not.toHaveBeenCalled();
    });
  });

  it('passes actor to scoped read methods', async () => {
    const request = mockRequest({
      params: { id: '5' },
      query: {},
      user: { userId: 1, email: 'admin@example.com', role: 'admin' },
    }) as any;
    const actor = { userId: 1, email: 'admin@example.com', role: 'admin' };
    mockedService.findById.mockResolvedValue(null);
    mockedService.listActive.mockResolvedValue({
      data: [],
      pagination: { total_records: 0, page: 1, per_page: 10, total_pages: 0 },
    });
    mockedService.exportToExcel.mockResolvedValue({
      buffer: Buffer.from('test'),
      filename: 'users.xlsx',
      rowCount: 0,
    });

    await userController.findById(request, res as Response);
    await userController.findAllActive(request, res as Response);
    await userController.exportExcel(request, res as Response);

    expect(mockedService.findById).toHaveBeenCalledWith(5, actor);
    expect(mockedService.listActive).toHaveBeenCalledWith(
      actor,
      expect.objectContaining({ page: 1, limit: 10 })
    );
    expect(mockedService.exportToExcel).toHaveBeenCalledWith(expect.any(Object), actor);
  });
});
