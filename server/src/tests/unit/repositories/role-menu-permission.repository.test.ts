const findManyMock = jest.fn();

jest.mock('../../../application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    roleMenuPermission: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: findManyMock,
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      upsert: jest.fn(),
    },
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

import roleMenuPermissionRepository from '@repositories/role-menu-permission.repository';

describe('RoleMenuPermissionRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findByRoleId', () => {
    it('should return permissions for role', async () => {
      findManyMock.mockResolvedValue([{ menuId: 1, canView: true }]);

      const result = await roleMenuPermissionRepository.findByRoleId(1);

      expect(result).toHaveLength(1);
    });
  });
});
