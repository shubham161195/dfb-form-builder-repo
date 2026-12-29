import authService from '@services/auth.service';
import userRepository from '@repositories/user.repository';
import tokenBlacklistService from '@services/token-blacklist.service';

jest.mock('@repositories/user.repository');
jest.mock('@services/token-blacklist.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

jest.mock('@config/jwt', () => ({
  generateTokenPair: jest.fn().mockReturnValue({
    access_token: 'access',
    refresh_token: 'refresh',
    expires_at: 123456,
  }),
  verifyRefreshToken: jest.fn(),
  verifyAccessToken: jest.fn(),
}));

const mockedUserRepo = userRepository as jest.Mocked<typeof userRepository>;
const mockedTokenBlacklist = tokenBlacklistService as jest.Mocked<typeof tokenBlacklistService>;

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should throw when user not found', async () => {
      mockedUserRepo.findByEmail.mockResolvedValue(null);

      await expect(authService.login('missing@example.com', 'password')).rejects.toThrow();
    });
  });

  describe('verifyToken', () => {
    it('should return false when token verification throws', async () => {
      const { verifyAccessToken } = require('@config/jwt');
      verifyAccessToken.mockImplementation(() => {
        throw new Error('invalid token');
      });
      mockedTokenBlacklist.isBlacklisted.mockResolvedValue(false);

      await expect(authService.verifyToken('invalid-token')).resolves.toBe(false);
    });
  });
});
