import { CacheKeys } from '@constants/cache.constants';
import redisService from '@helpers/redis.helper';
import {
  buildMenuListCacheKey,
  getMenuCache,
  invalidateMenuCache,
  setMenuCache,
} from '@application/helpers/menu-cache.helper';

jest.mock('@helpers/redis.helper', () => ({
  __esModule: true,
  default: {
    isReady: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    scan: jest.fn(),
    keys: jest.fn(),
    deleteByPattern: jest.fn(),
    del: jest.fn(),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRedis = redisService as jest.Mocked<typeof redisService>;

describe('menu-cache.helper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getMenuCache', () => {
    it('returns null when redis is not ready', async () => {
      mockedRedis.isReady.mockReturnValue(false);

      const result = await getMenuCache('menu:id:1');

      expect(result).toBeNull();
      expect(mockedRedis.get).not.toHaveBeenCalled();
    });

    it('returns cached value when redis is ready', async () => {
      mockedRedis.isReady.mockReturnValue(true);
      mockedRedis.get.mockResolvedValue({ id: 1 });

      const result = await getMenuCache<{ id: number }>('menu:id:1');

      expect(result).toEqual({ id: 1 });
      expect(mockedRedis.get).toHaveBeenCalledWith('menu:id:1');
    });
  });

  describe('setMenuCache', () => {
    it('skips write when redis is not ready', async () => {
      mockedRedis.isReady.mockReturnValue(false);

      await setMenuCache('menu:active', []);

      expect(mockedRedis.set).not.toHaveBeenCalled();
    });

    it('writes value when redis is ready', async () => {
      mockedRedis.isReady.mockReturnValue(true);

      await setMenuCache('menu:active', [{ id: 1 }], 900);

      expect(mockedRedis.set).toHaveBeenCalledWith('menu:active', [{ id: 1 }], 900);
    });
  });

  describe('invalidateMenuCache', () => {
    it('deletes all menu keys when redis is ready', async () => {
      mockedRedis.isReady.mockReturnValue(true);
      mockedRedis.deleteByPattern.mockResolvedValue(2);

      await invalidateMenuCache();

      expect(mockedRedis.deleteByPattern).toHaveBeenCalledWith(CacheKeys.menuAllPattern());
    });

    it('skips delete when no keys exist', async () => {
      mockedRedis.isReady.mockReturnValue(true);
      mockedRedis.deleteByPattern.mockResolvedValue(0);

      await invalidateMenuCache();

      expect(mockedRedis.deleteByPattern).toHaveBeenCalledWith(CacheKeys.menuAllPattern());
    });
  });

  describe('buildMenuListCacheKey', () => {
    it('builds a stable JSON key from list options', () => {
      const key = buildMenuListCacheKey({
        page: 2,
        limit: 20,
        search: 'dash',
        isActive: true,
        parentId: null,
        sortBy: 'name',
        sortOrder: 'DESC',
      });

      expect(key).toBe(
        JSON.stringify({
          page: 2,
          limit: 20,
          search: 'dash',
          isActive: true,
          parentId: null,
          sortBy: 'name',
          sortOrder: 'DESC',
        })
      );
    });
  });
});
