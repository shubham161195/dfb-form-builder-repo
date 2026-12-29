import jwtUtil from '@application/utils/jwt.util';
import type { UserMasterWithRelations } from '@application/databases/prisma/prisma.types';
import { logger } from '@config/logger';
import { TokenPair } from '@interfaces/jwt.interface';
import { UserStatus, LoginStatus } from '@application/databases/prisma/sqlite-enums';
import userRepository from '@repositories/user.repository';
import tokenBlacklistService from '@services/token-blacklist.service';
import loginHistoryService from '@services/login-history.service';
import {
  hashPassword,
  comparePassword,
  DUMMY_PASSWORD_HASH,
} from '@application/helpers/password.helper';

/**
 * Auth Service
 * Business logic for login, logout, token refresh, verification, and password change
 */
class AuthService {
  /**
   * Method to authenticate a user and issue a token pair.
   * Records success/failure in login history. Optional context carries the login device.
   *
   * @param email
   * @param password
   * @param context
   *
   * @returns object containing the user and issued tokens
   */
  async login(
    email: string,
    password: string,
    context?: { loginDevice?: string | null }
  ): Promise<{ user: UserMasterWithRelations; tokens: TokenPair }> {
    const user = await userRepository.findByEmailWithPassword(email);

    // Always run a bcrypt comparison — against the real hash when present, or a
    // fixed dummy hash otherwise — so the response takes the same time whether
    // or not the account exists. This closes the timing side channel that would
    // otherwise let an attacker enumerate registered emails.
    const hashToCompare = user?.password || DUMMY_PASSWORD_HASH;
    const isPasswordValid = await comparePassword(password, hashToCompare);

    if (!user || !user.password || !isPasswordValid) {
      // One generic message for every credential failure (unknown email, no
      // stored hash, wrong password) so the response cannot distinguish them.
      // Expected, user-driven outcome → warn, not error.
      logger.warn({ email }, 'Failed login attempt');
      // Record the failed attempt. userId is null when the email is unknown.
      await loginHistoryService.record({
        userId: user?.id ?? null,
        status: LoginStatus.FAILED,
        loginDevice: context?.loginDevice ?? null,
      });
      throw new Error('Invalid email or password');
    }

    // Account-state problems are surfaced only AFTER credentials are verified,
    // so the deactivated-account message cannot be used to enumerate users:
    // reaching it already requires knowing the correct password.
    if (user.status !== UserStatus.ACTIVE) {
      logger.warn({ email: user.email }, 'Login blocked: account is deactivated');
      await loginHistoryService.record({
        userId: user.id,
        status: LoginStatus.FAILED,
        loginDevice: context?.loginDevice ?? null,
      });
      throw new Error('Your account has been deactivated. Please contact support.');
    }

    // Same role-active rules as authenticate / refreshToken
    // (resolveActiveRoleNameByUserId): missing, soft-deleted, or status=false
    // must not receive tokens. Checked after password + user ACTIVE so role
    // deactivation cannot be used to enumerate accounts.
    const activeRoleName = await userRepository.resolveActiveRoleNameByUserId(user.id);
    if (!activeRoleName) {
      logger.warn(
        { email: user.email, userId: user.id },
        'Login blocked: role is deactivated or missing'
      );
      await loginHistoryService.record({
        userId: user.id,
        status: LoginStatus.FAILED,
        loginDevice: context?.loginDevice ?? null,
      });
      throw new Error('Your role has been deactivated. Please contact support.');
    }

    try {
      await userRepository.updateLastLogin(user.id);
      // Record the successful login for the audit trail.
      await loginHistoryService.record({
        userId: user.id,
        status: LoginStatus.SUCCESS,
        loginDevice: context?.loginDevice ?? null,
      });

      const tokens = jwtUtil.generateTokenPair({
        userId: user.id,
        email: user.email,
        role: activeRoleName,
      });

      const userWithRelations = (await userRepository.findById(user.id)) ?? user;
      logger.info({ userId: user.id }, 'User logged in');
      return { user: userWithRelations, tokens };
    } catch (error: unknown) {
      // Only genuine failures (DB/token issuance) reach here → error level.
      logger.error({ err: error }, 'Error issuing session during login');
      throw error;
    }
  }

  /**
   * Method to issue a new access token from a valid refresh token (no rotation).
   *
   * @param refreshToken
   *
   * @returns object containing the new access token
   */
  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const decoded = jwtUtil.verifyRefreshToken(refreshToken);

      // Honor revocation even on the non-rotating refresh path: a refresh token
      // blacklisted at logout, or invalidated by a password change, must not be
      // able to mint fresh access tokens.
      const isBlacklisted = await tokenBlacklistService.isBlacklisted(refreshToken);
      if (isBlacklisted) {
        throw new Error('Refresh token has been revoked');
      }

      const isUserInvalidated = await tokenBlacklistService.isTokenInvalidatedByUser(refreshToken);
      if (isUserInvalidated) {
        throw new Error('Session has been invalidated. Please login again.');
      }

      // Resolve the role fresh from the DB; do not fall back to the token's
      // (possibly stale) claim, otherwise a revoked/deactivated role would be
      // re-minted into the new access token.
      const roleName = await userRepository.resolveActiveRoleNameByUserId(decoded.userId);

      const accessToken = jwtUtil.generateAccessToken({
        userId: decoded.userId,
        email: decoded.email,
        role: roleName,
      });

      logger.info({}, 'Access token refreshed successfully');
      return { accessToken };
    } catch (error: unknown) {
      logger.error({ err: error }, 'Error refreshing token');
      throw new Error('Failed to refresh token');
    }
  }

  /**
   * Method to verify an access token signature and blacklist status.
   *
   * @param token
   *
   * @returns true if the token is valid and not blacklisted, otherwise false
   */
  async verifyToken(token: string): Promise<boolean> {
    try {
      jwtUtil.verifyAccessToken(token);
      const isBlacklisted = await tokenBlacklistService.isBlacklisted(token);
      return !isBlacklisted;
    } catch (error: unknown) {
      logger.error({ err: error }, 'Token verification failed');
      return false;
    }
  }

  /**
   * Method to log out by blacklisting the access token and optional refresh token.
   *
   * @param accessToken
   * @param refreshToken
   *
   * @returns void
   */
  async logout(accessToken: string, refreshToken?: string): Promise<void> {
    try {
      await tokenBlacklistService.addToBlacklist(accessToken, 'logout');
      if (refreshToken) {
        await tokenBlacklistService.addToBlacklist(refreshToken, 'logout');
      }

      const decoded = jwtUtil.decodeToken(accessToken);
      logger.info({ email: decoded?.email }, 'User logged out');
    } catch (error: unknown) {
      logger.error({ err: error }, 'Error in logout service');
      throw new Error('Failed to logout');
    }
  }

  /**
   * Method to change a user's password and invalidate all existing sessions.
   *
   * @param userId
   * @param currentPassword
   * @param newPassword
   *
   * @returns void
   */
  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    try {
      const user = await userRepository.findByIdWithPassword(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const isPasswordValid = await comparePassword(currentPassword, user.password);
      if (!isPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      const hashedPassword = await hashPassword(newPassword);
      await userRepository.updatePassword(userId, hashedPassword);
      await tokenBlacklistService.invalidateAllUserTokens(userId, 'password_change');
      logger.info({ userId }, 'Password changed successfully');
    } catch (error: unknown) {
      logger.error({ err: error, userId }, 'Error changing password');
      throw error;
    }
  }

  /**
   * Method to refresh tokens with rotation (new pair issued; old refresh token blacklisted).
   *
   * @param refreshToken
   *
   * @returns new access and refresh token pair
   */
  async refreshTokenWithRotation(refreshToken: string): Promise<TokenPair> {
    try {
      const decoded = jwtUtil.verifyRefreshToken(refreshToken);
      const isBlacklisted = await tokenBlacklistService.isBlacklisted(refreshToken);
      if (isBlacklisted) {
        throw new Error('Refresh token has been revoked');
      }

      const isUserInvalidated = await tokenBlacklistService.isTokenInvalidatedByUser(refreshToken);
      if (isUserInvalidated) {
        throw new Error('Session has been invalidated. Please login again.');
      }

      // Resolve fresh from the DB; never fall back to the token's stale claim.
      const roleName = await userRepository.resolveActiveRoleNameByUserId(decoded.userId);

      const newTokens = jwtUtil.generateTokenPair({
        userId: decoded.userId,
        email: decoded.email,
        role: roleName,
      });

      await tokenBlacklistService.addToBlacklist(refreshToken, 'token_rotation');
      logger.info({ email: decoded.email }, 'Tokens refreshed with rotation');
      return newTokens;
    } catch (error: unknown) {
      logger.error({ err: error }, 'Invalid refresh token');
      throw new Error('Invalid refresh token');
    }
  }
}

export default new AuthService();
