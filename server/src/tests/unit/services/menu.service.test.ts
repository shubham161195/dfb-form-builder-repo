import menuService from '@services/menu.service';
import menuRepository from '@repositories/menu.repository';
import {
  getMenuCache,
  invalidateMenuCache,
  setMenuCache,
} from '@application/helpers/menu-cache.helper';
import { CacheKeys } from '@constants/cache.constants';
import { submitEntityCreateApproval, submitEntityUpdateApproval } from '@application/helpers/approval.helper';

jest.mock('@repositories/menu.repository');
jest.mock('@repositories/role.repository');
jest.mock('@repositories/role-menu-permission.repository');
jest.mock('@application/helpers/menu-cache.helper');
jest.mock('@application/helpers/approval.helper', () => ({
  approveEntityApprovalRequest: jest.fn(),
  rejectEntityApprovalRequest: jest.fn(),
  loadEntityListApprovalData: jest.fn().mockResolvedValue({
    pendingByEntityId: new Map(),
    pendingCreates: [],
  }),
  submitEntityCreateApproval: jest.fn(),
  submitEntityUpdateApproval: jest.fn(),
  submitEntityDeleteApproval: jest.fn(),
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRepo = menuRepository as jest.Mocked<typeof menuRepository>;
const mockedGetMenuCache = getMenuCache as jest.MockedFunction<typeof getMenuCache>;
const mockedSetMenuCache = setMenuCache as jest.MockedFunction<typeof setMenuCache>;
const mockedInvalidateMenuCache = invalidateMenuCache as jest.MockedFunction<
  typeof invalidateMenuCache
>;
const mockedSubmitCreate = submitEntityCreateApproval as jest.MockedFunction<
  typeof submitEntityCreateApproval
>;
const mockedSubmitUpdate = submitEntityUpdateApproval as jest.MockedFunction<
  typeof submitEntityUpdateApproval
>;

describe('MenuService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findById', () => {
    it('returns cached menu without hitting repository', async () => {
      const cachedMenu = { id: 1, name: 'Dashboard', route: '/dashboard' } as any;
      mockedGetMenuCache.mockResolvedValue(cachedMenu);

      const result = await menuService.findById(1);

      expect(mockedGetMenuCache).toHaveBeenCalledWith(CacheKeys.menuById(1));
      expect(mockedRepo.findById).not.toHaveBeenCalled();
      expect(result).toEqual(cachedMenu);
    });

    it('loads from repository and caches on miss', async () => {
      const menu = { id: 2, name: 'Users', route: '/users' } as any;
      mockedGetMenuCache.mockResolvedValue(null);
      mockedRepo.findById.mockResolvedValue(menu);

      const result = await menuService.findById(2);

      expect(mockedRepo.findById).toHaveBeenCalledWith(2);
      expect(mockedSetMenuCache).toHaveBeenCalledWith(CacheKeys.menuById(2), menu);
      expect(result).toEqual(menu);
    });
  });

  describe('findMenuTree', () => {
    it('should return menu tree from repository', async () => {
      mockedGetMenuCache.mockResolvedValue(null);
      mockedRepo.getMenuTree.mockResolvedValue([] as any);

      const result = await menuService.findMenuTree(true);

      expect(mockedRepo.getMenuTree).toHaveBeenCalledWith(true);
      expect(result).toEqual([]);
    });
  });

  describe('create', () => {
    it('invalidates cache when menu is applied immediately', async () => {
      const menu = { id: 3, name: 'Reports', route: '/reports' } as any;
      mockedSubmitCreate.mockResolvedValue({ kind: 'applied', data: menu });

      await menuService.create(
        { name: 'Reports', route: '/reports' },
        { userId: 1, role: 'admin' } as any
      );

      expect(mockedInvalidateMenuCache).toHaveBeenCalled();
      expect(mockedSetMenuCache).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('invalidates cache when menu update is applied immediately', async () => {
      const menu = {
        id: 6,
        name: 'Old Name',
        route: '/settings',
        isActive: true,
        updatedAt: 1785153036,
      } as any;
      const updatedMenu = { ...menu, name: 'New Name' };
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(menu);
      mockedSubmitUpdate.mockResolvedValue({ kind: 'applied', data: updatedMenu });

      await menuService.update(6, { name: 'New Name' }, { userId: 1, role: 'admin' } as any);

      expect(mockedInvalidateMenuCache).toHaveBeenCalled();
      expect(mockedSetMenuCache).not.toHaveBeenCalled();
    });

    it('does not invalidate cache when update is pending approval', async () => {
      const menu = {
        id: 7,
        name: 'Users',
        route: '/users',
        isActive: true,
        updatedAt: 1785153036,
      } as any;
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(menu);
      mockedSubmitUpdate.mockResolvedValue({
        kind: 'pending',
        approvalRequestId: 1,
        requestNo: 'REQ-001',
      });

      await menuService.update(7, { name: 'Users Updated' }, { userId: 1, role: 'user' } as any);

      expect(mockedInvalidateMenuCache).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('invalidates cache when menu status changes', async () => {
      const menu = {
        id: 4,
        name: 'Settings',
        route: '/settings',
        isActive: true,
        updatedAt: 1785153036,
      } as any;
      const updatedMenu = { ...menu, isActive: false };
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(menu);
      mockedSubmitUpdate.mockResolvedValue({ kind: 'applied', data: updatedMenu });

      const result = await menuService.updateStatus(4, 'inactive', {
        userId: 1,
        role: 'admin',
      } as any);

      expect(mockedSubmitUpdate).toHaveBeenCalled();
      expect(mockedRepo.update).not.toHaveBeenCalled();
      expect(mockedInvalidateMenuCache).toHaveBeenCalled();
      expect(mockedSetMenuCache).not.toHaveBeenCalled();
      expect(result?.kind).toBe('applied');
    });

    it('does not invalidate cache when status is unchanged', async () => {
      const menu = { id: 5, name: 'Users', route: '/users', isActive: true } as any;
      mockedRepo.findByIdIncludingInactive.mockResolvedValue(menu);

      const result = await menuService.updateStatus(5, 'active', {
        userId: 1,
        role: 'admin',
      } as any);

      expect(mockedRepo.update).not.toHaveBeenCalled();
      expect(mockedSubmitUpdate).not.toHaveBeenCalled();
      expect(mockedInvalidateMenuCache).not.toHaveBeenCalled();
      expect(result).toEqual({ kind: 'applied', data: menu });
    });
  });
});
