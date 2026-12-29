import redisService from '@helpers/redis.helper';
import {
  buildListCacheKey,
  getEntityCache,
  invalidateEntityCache,
  setEntityCache,
} from '@application/helpers/entity-cache.helper';

jest.mock('@helpers/redis.helper', () => ({
  __esModule: true,
  default: {
    isReady: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    deleteByPattern: jest.fn(),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedRedis = redisService as jest.Mocked<typeof redisService>;

describe('entity-cache.helper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('buildListCacheKey returns stable JSON', () => {
    expect(buildListCacheKey({ page: 1, search: 'test' })).toBe(
      JSON.stringify({ page: 1, search: 'test' })
    );
  });

  it('invalidateEntityCache calls deleteByPattern', async () => {
    mockedRedis.isReady.mockReturnValue(true);
    mockedRedis.deleteByPattern.mockResolvedValue(3);

    await invalidateEntityCache('role:*', 'Role');

    expect(mockedRedis.deleteByPattern).toHaveBeenCalledWith('role:*');
  });

  it('getEntityCache returns null when redis is not ready', async () => {
    mockedRedis.isReady.mockReturnValue(false);

    const result = await getEntityCache('role:id:1', 'Role');

    expect(result).toBeNull();
    expect(mockedRedis.get).not.toHaveBeenCalled();
  });

  it('setEntityCache writes when redis is ready', async () => {
    mockedRedis.isReady.mockReturnValue(true);

    await setEntityCache('role:active', [], 'Role', 900);

    expect(mockedRedis.set).toHaveBeenCalledWith('role:active', [], 900);
  });
});
