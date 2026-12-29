import { toTokenPairDTO } from '@dtos/auth.dto';
import authService from '@services/auth.service';
import { Request, Response } from 'express';

/**
 * Auth Controller
 * Handles HTTP requests for authentication operations
 */
class AuthController {
  /**
   * Method to log in a user with email and password.
   * Passes the User-Agent as login device for the login history audit trail.
   *
   * @param req
   * @param res
   *
   * @returns object containing the access and refresh tokens
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      // Capture the calling device (User-Agent) for the login audit trail.
      const loginDevice = req.headers['user-agent'] ?? null;
      const { tokens } = await authService.login(email, password, { loginDevice });
      res.sendSuccess(toTokenPairDTO(tokens), 'Login successful');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Login failed';
      res.sendUnauthorized(message);
    }
  }

  /**
   * Method to refresh an access token using a valid refresh token.
   *
   * @param req
   * @param res
   *
   * @returns object containing the new access token
   */
  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refresh_token: refreshToken } = req.body;

      if (!refreshToken) {
        res.sendBadRequest('Refresh token is required');
        return;
      }

      const { accessToken } = await authService.refreshToken(refreshToken);
      res.sendSuccess({ access_token: accessToken }, 'Token refreshed successfully');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Token refresh failed';
      res.sendUnauthorized(message);
    }
  }

  /**
   * Method to verify whether an access token is valid and not blacklisted.
   *
   * @param req
   * @param res
   *
   * @returns object containing is_valid boolean
   */
  async verifyToken(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.body;

      if (!token) {
        res.sendBadRequest('Token is required');
        return;
      }

      const isValid = await authService.verifyToken(token);
      res.sendSuccess({ is_valid: isValid }, isValid ? 'Token is valid' : 'Token is invalid');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Token verification failed';
      res.sendBadRequest(message);
    }
  }

  /**
   * Method to log out the current session by blacklisting tokens.
   *
   * @param req
   * @param res
   *
   * @returns success message with null data
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      const accessToken = req.token;
      const { refresh_token: refreshToken } = req.body;

      if (!accessToken) {
        res.sendBadRequest('No active session');
        return;
      }

      await authService.logout(accessToken, refreshToken);
      res.sendSuccess(null, 'Logged out successfully');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Logout failed';
      res.sendBadRequest(message);
    }
  }

  /**
   * Method to change the authenticated user's password.
   * Invalidates existing sessions after a successful change.
   *
   * @param req
   * @param res
   *
   * @returns success message instructing the user to log in again
   */
  async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const { current_password: currentPassword, new_password: newPassword } = req.body;
      const userId = req.user?.userId;

      if (!userId) {
        res.sendUnauthorized('Authentication required');
        return;
      }

      if (!currentPassword || !newPassword) {
        res.sendBadRequest('Current password and new password are required');
        return;
      }

      await authService.changePassword(userId, currentPassword, newPassword);
      res.sendSuccess(
        null,
        'Password changed successfully. Please login again with your new password.'
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Password change failed';
      res.sendBadRequest(message);
    }
  }

  /**
   * Method to refresh tokens with rotation (issues a new token pair and revokes the old refresh token).
   *
   * @param req
   * @param res
   *
   * @returns object containing the new access and refresh tokens
   */
  async refreshTokenWithRotation(req: Request, res: Response): Promise<void> {
    try {
      const { refresh_token: refreshToken } = req.body;

      if (!refreshToken) {
        res.sendBadRequest('Refresh token is required');
        return;
      }

      const tokens = await authService.refreshTokenWithRotation(refreshToken);
      res.sendSuccess(toTokenPairDTO(tokens), 'Tokens refreshed successfully');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Token refresh failed';
      res.sendUnauthorized(message);
    }
  }
}

export default new AuthController();
