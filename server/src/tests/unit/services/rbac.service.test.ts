import rbacService from '@services/rbac.service';
import roleRepository from '@repositories/role.repository';
import roleMenuPermissionRepository from '@repositories/role-menu-permission.repository';
import { MenuRoute, PermissionAction } from '@constants/rbac.constants';

jest.mock('@repositories/role.repository');
jest.mock('@repositories/role-menu-permission.repository');
jest.mock('@helpers/redis.helper', () => ({
  __esModule: true,
  default: { get: jest.fn(), set: jest.fn(), del: jest.fn() },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRoleRepo = roleRepository as jest.Mocked<typeof roleRepository>;
const mockedPermissionRepo = roleMenuPermissionRepository as jest.Mocked<
  typeof roleMenuPermissionRepository
>;

describe('RbacService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getEffectivePermissionMap', () => {
    it('uses stored flags for super admin and keeps RBAC Permission recoverable', async () => {
      mockedRoleRepo.findByName.mockResolvedValue({ id: 1, name: 'super_admin' } as any);
      mockedPermissionRepo.findByRoleId.mockResolvedValue([
        {
          menu: { route: MenuRoute.FORM_BUILDER },
          canView: false,
          canAdd: false,
          canEdit: false,
          canDelete: false,
          canExport: false,
          canImport: false,
          canStatus: false,
          canApproval: false,
        },
      ] as any);

      const result = await rbacService.getEffectivePermissionMap('super_admin');

      expect(result[MenuRoute.FORM_BUILDER].view).toBe(false);
      expect(result[MenuRoute.PERMISSIONS]).toEqual({
        view: true,
        add: true,
        edit: true,
        delete: true,
        export: true,
        import: true,
        status: true,
        approval: true,
      });
    });
  });

  describe('hasPermission', () => {
    it('denies super admin when the stored form builder view flag is off', async () => {
      mockedRoleRepo.findByName.mockResolvedValue({ id: 1, name: 'super_admin' } as any);
      mockedPermissionRepo.findByRoleId.mockResolvedValue([
        {
          menu: { route: MenuRoute.FORM_BUILDER },
          canView: false,
          canAdd: false,
          canEdit: false,
          canDelete: false,
          canExport: false,
          canImport: false,
          canStatus: false,
          canApproval: false,
        },
      ] as any);

      await expect(
        rbacService.hasPermission('super_admin', MenuRoute.FORM_BUILDER, PermissionAction.VIEW)
      ).resolves.toBe(false);
    });
  });
});
