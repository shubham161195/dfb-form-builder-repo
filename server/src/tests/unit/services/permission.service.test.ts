import permissionService from '@services/permission.service';
import roleRepository from '@repositories/role.repository';
import roleMenuPermissionRepository from '@repositories/role-menu-permission.repository';
import menuRepository from '@repositories/menu.repository';

jest.mock('@repositories/role.repository');
jest.mock('@repositories/role-menu-permission.repository');
jest.mock('@repositories/menu.repository');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRoleRepo = roleRepository as jest.Mocked<typeof roleRepository>;
const mockedPermissionRepo = roleMenuPermissionRepository as jest.Mocked<
  typeof roleMenuPermissionRepository
>;
const mockedMenuRepo = menuRepository as jest.Mocked<typeof menuRepository>;

describe('PermissionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getRolePermissions', () => {
    it('should throw when role not found', async () => {
      mockedRoleRepo.findById.mockResolvedValue(null);

      await expect(permissionService.getRolePermissions(999)).rejects.toThrow(
        'Role with id 999 not found'
      );
    });

    it('should return permissions for valid role', async () => {
      mockedRoleRepo.findById.mockResolvedValue({ id: 1, name: 'Admin' } as any);
      mockedMenuRepo.findAllActive.mockResolvedValue([] as any);
      mockedPermissionRepo.findByRoleId.mockResolvedValue([] as any);

      const result = await permissionService.getRolePermissions(1);

      expect(result.role_id).toBe(1);
      expect(result.permissions).toEqual([]);
    });

    it('should include import flag in role permissions response', async () => {
      mockedRoleRepo.findById.mockResolvedValue({ id: 1, name: 'Admin' } as any);
      mockedMenuRepo.findAllActive.mockResolvedValue([
        { id: 10, name: 'States', route: '/admin/states' },
      ] as any);
      mockedPermissionRepo.findByRoleId.mockResolvedValue([
        {
          menuId: 10,
          canView: true,
          canAdd: false,
          canEdit: false,
          canDelete: false,
          canExport: false,
          canStatus: false,
          canApproval: false,
          canImport: true,
        },
      ] as any);

      const result = await permissionService.getRolePermissions(1);

      expect(result.permissions[0].permissions.import).toBe(true);
      expect(result.permissions[0].permissions.export).toBe(false);
    });
  });
});
