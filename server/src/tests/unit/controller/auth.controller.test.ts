import { Request, Response } from 'express';

import authController from '@controllers/auth.controller';
import authService from '@services/auth.service';
import { mockRequest, mockResponse } from '../../helpers/mock-express';

jest.mock('@services/auth.service');

jest.mock('@config/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

const mockedAuthService = authService as jest.Mocked<typeof authService>;

describe('AuthController', () => {
  let res: ReturnType<typeof mockResponse>;

  beforeEach(() => {
    jest.clearAllMocks();
    res = mockResponse();
  });

  describe('login', () => {
    it('should return tokens on successful login', async () => {
      const tokens = { accessToken: 'access', refreshToken: 'refresh', expiresAt: 123456 };
      mockedAuthService.login.mockResolvedValue({ tokens } as any);

      await authController.login(
        mockRequest({ body: { email: 'user@example.com', password: 'Pass1234' } }) as Request,
        res as Response
      );

      expect(mockedAuthService.login).toHaveBeenCalledWith('user@example.com', 'Pass1234');
      expect(res.sendSuccess).toHaveBeenCalledWith(
        { access_token: 'access', refresh_token: 'refresh', expires_at: 123456 },
        'Login successful'
      );
    });

    it('should return unauthorized on login failure', async () => {
      mockedAuthService.login.mockRejectedValue(new Error('Invalid credentials'));

      await authController.login(
        mockRequest({ body: { email: 'user@example.com', password: 'wrong' } }) as Request,
        res as Response
      );

      expect(res.sendUnauthorized).toHaveBeenCalledWith('Invalid credentials');
    });
  });

  describe('refreshToken', () => {
    it('should return new access token', async () => {
      mockedAuthService.refreshToken.mockResolvedValue({ accessToken: 'new-access' } as any);

      await authController.refreshToken(
        mockRequest({ body: { refresh_token: 'refresh-token' } }) as Request,
        res as Response
      );

      expect(res.sendSuccess).toHaveBeenCalledWith(
        { access_token: 'new-access' },
        'Token refreshed successfully'
      );
    });

    it('should return bad request when refresh token is missing', async () => {
      await authController.refreshToken(mockRequest({ body: {} }) as Request, res as Response);
      expect(res.sendBadRequest).toHaveBeenCalledWith('Refresh token is required');
    });
  });
});
