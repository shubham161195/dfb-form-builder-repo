import tokenBlacklistService from '@services/token-blacklist.service';

jest.mock('@helpers/redis.helper', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    exists: jest.fn(),
  },
}));

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

describe('TokenBlacklistService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('isBlacklisted', () => {
    it('should return false when token is not blacklisted', async () => {
      const redisService = require('@helpers/redis.helper').default;
      redisService.exists.mockResolvedValue(false);

      await expect(tokenBlacklistService.isBlacklisted('token')).resolves.toBe(false);
    });
  });
});
