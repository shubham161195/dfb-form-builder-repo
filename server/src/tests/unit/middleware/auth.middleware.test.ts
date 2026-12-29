import { Response } from 'express';

import { PermissionAction, MenuRoute } from '@constants/rbac.constants';
import { attachPermissions, authenticate, requirePermission } from '@middleware/auth.middleware';
import rbacService from '@services/rbac.service';
import userRepository from '@repositories/user.repository';
import jwtUtil from '@application/utils/jwt.util';
import tokenBlacklistService from '@services/token-blacklist.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/rbac.service');
jest.mock('@repositories/user.repository');
jest.mock('@application/utils/jwt.util');
jest.mock('@services/token-blacklist.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRbacService = rbacService as jest.Mocked<typeof rbacService>;
const mockedUserRepository = userRepository as jest.Mocked<typeof userRepository>;
const mockedJwtUtil = jwtUtil as jest.Mocked<typeof jwtUtil>;
const mockedTokenBlacklist = tokenBlacklistService as jest.Mocked<typeof tokenBlacklistService>;

describe('authenticate', () => {
  let res: ReturnType<typeof mockResponse>;
  let next: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
    next = jest.fn();
    mockedJwtUtil.verifyAccessToken.mockReturnValue({
      userId: 38,
      email: 'vinod@example.com',
      role: undefined,
    } as any);
    mockedTokenBlacklist.isBlacklisted.mockResolvedValue(false);
    mockedTokenBlacklist.isTokenInvalidatedByUser.mockResolvedValue(false);
  });

  it('should resolve role from database instead of stale JWT claim', async () => {
    mockedUserRepository.resolveActiveRoleNameByUserId.mockResolvedValue('manager');

    const req = mockRequest({
      headers: { authorization: 'Bearer test-token' },
    }) as any;

    await authenticate(req, res as Response, next);

    expect(mockedUserRepository.resolveActiveRoleNameByUserId).toHaveBeenCalledWith(38);
    expect(req.user?.role).toBe('manager');
    expect(next).toHaveBeenCalled();
  });
});

describe('requirePermission', () => {
  let res: ReturnType<typeof mockResponse>;
  let next: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
    next = jest.fn();
  });

  it('should allow access when DB-resolved role has menu view permission', async () => {
    mockedRbacService.hasPermission.mockResolvedValue(true);
    const middleware = requirePermission(MenuRoute.MENUS, PermissionAction.VIEW);

    await middleware(
      mockRequest({ user: { userId: 38, email: 'vinod@example.com', role: 'manager' } }) as any,
      res as Response,
      next
    );

    expect(mockedRbacService.hasPermission).toHaveBeenCalledWith(
      'manager',
      MenuRoute.MENUS,
      PermissionAction.VIEW
    );
    expect(next).toHaveBeenCalled();
  });
});

describe('attachPermissions', () => {
  let res: ReturnType<typeof mockResponse>;
  let next: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
    (res as any).locals = {};
    next = jest.fn();
  });

  it('should resolve flags from RBAC for super_admin', async () => {
    mockedRbacService.getEffectivePermissionMap.mockResolvedValue({
      [MenuRoute.ROLES]: {
        [PermissionAction.VIEW]: false,
        [PermissionAction.ADD]: false,
        [PermissionAction.EDIT]: false,
        [PermissionAction.DELETE]: false,
        [PermissionAction.EXPORT]: false,
        [PermissionAction.STATUS]: false,
        [PermissionAction.APPROVAL]: false,
      },
    });

    const middleware = attachPermissions(MenuRoute.ROLES);

    await middleware(
      mockRequest({ user: { userId: 1, email: 'admin@example.com', role: 'super_admin' } }) as any,
      res as Response,
      next
    );

    expect(mockedRbacService.getEffectivePermissionMap).toHaveBeenCalledWith('super_admin');
    expect(res.locals.permissions).toEqual({
      menu: MenuRoute.ROLES,
      [PermissionAction.VIEW]: false,
      [PermissionAction.ADD]: false,
      [PermissionAction.EDIT]: false,
      [PermissionAction.DELETE]: false,
      [PermissionAction.EXPORT]: false,
      [PermissionAction.STATUS]: false,
      [PermissionAction.APPROVAL]: false,
      [PermissionAction.IMPORT]: false,
    });
    expect(next).toHaveBeenCalled();
  });

  it('should leave flags false for super_admin when the menu is missing from the permission map', async () => {
    mockedRbacService.getEffectivePermissionMap.mockResolvedValue({});

    const middleware = attachPermissions('/admin/unseeded-menu');

    await middleware(
      mockRequest({ user: { userId: 1, email: 'admin@example.com', role: 'super_admin' } }) as any,
      res as Response,
      next
    );

    expect(mockedRbacService.getEffectivePermissionMap).toHaveBeenCalledWith('super_admin');
    expect(res.locals.permissions?.view).toBe(false);
    expect(res.locals.permissions?.add).toBe(false);
  });

  it('should resolve flags from RBAC for non-super-admin roles', async () => {
    mockedRbacService.getEffectivePermissionMap.mockResolvedValue({
      [MenuRoute.ROLES]: {
        [PermissionAction.VIEW]: true,
        [PermissionAction.ADD]: false,
        [PermissionAction.EDIT]: false,
        [PermissionAction.DELETE]: false,
        [PermissionAction.EXPORT]: false,
        [PermissionAction.STATUS]: false,
        [PermissionAction.APPROVAL]: false,
      },
    });

    const middleware = attachPermissions(MenuRoute.ROLES);

    await middleware(
      mockRequest({ user: { userId: 2, email: 'user@example.com', role: 'admin' } }) as any,
      res as Response,
      next
    );

    expect(mockedRbacService.getEffectivePermissionMap).toHaveBeenCalledWith('admin');
    expect(res.locals.permissions).toEqual({
      menu: MenuRoute.ROLES,
      [PermissionAction.VIEW]: true,
      [PermissionAction.ADD]: false,
      [PermissionAction.EDIT]: false,
      [PermissionAction.DELETE]: false,
      [PermissionAction.EXPORT]: false,
      [PermissionAction.STATUS]: false,
      [PermissionAction.APPROVAL]: false,
      [PermissionAction.IMPORT]: false,
    });
  });
});
