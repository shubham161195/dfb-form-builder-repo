import { Response } from 'express';

import permissionController from '@controllers/permission.controller';
import permissionService from '@services/permission.service';
import rbacService from '@services/rbac.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/permission.service');
jest.mock('@services/rbac.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedService = permissionService as jest.Mocked<typeof permissionService>;
const mockedRbacService = rbacService as jest.Mocked<typeof rbacService>;

describe('PermissionController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('getMyPermissions', () => {
    it('should return current user permissions', async () => {
      mockedRbacService.getEffectivePermissionMap.mockResolvedValue({} as any);

      await permissionController.getMyPermissions(
        mockRequest({ user: { userId: 1, role: 'admin' } }) as any,
        res as Response
      );

      expect(mockedRbacService.getEffectivePermissionMap).toHaveBeenCalledWith('admin');
      expect(res.sendSuccess).toHaveBeenCalled();
    });
  });

  describe('getRolePermissions', () => {
    it('should return role permissions', async () => {
      mockedService.getRolePermissions.mockResolvedValue({ role_id: 1, permissions: [] } as any);

      await permissionController.getRolePermissions(
        mockRequest({ query: { role_id: '1' }, user: { userId: 1 } }) as any,
        res as Response
      );

      expect(mockedService.getRolePermissions).toHaveBeenCalled();
      expect(res.sendSuccess).toHaveBeenCalled();
    });
  });
});
