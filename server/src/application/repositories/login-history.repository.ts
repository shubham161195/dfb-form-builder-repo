
/**
 * Login History Repository
 * Append-only data access layer for user login attempts.
 * Supports create (write from auth flow) and paginated read only —
 * no update/delete because this is an audit trail.
 */

import prisma from '../databases/prisma/prisma.client';
import { LoginHistory, Prisma } from '@prisma/client';
import { LoginStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { unixTimestamp } from '@application/helpers/date.helper';

/**
 * Optional filters applied when listing login history records.
 * `from` / `to` are Unix seconds.
 */
export type LoginHistoryFilter = {
  userId?: number;
  status?: LoginStatus;
  from?: number;
  to?: number;
};

/**
 * Shape of a single login-history write.
 * `userId` may be null when the login email is unknown.
 */
export interface CreateLoginHistoryInput {
  userId?: number | null;
  status: LoginStatus;
  loginDevice?: string | null;
}

/**
 * A login-history row joined with the minimal user fields needed for display.
 */
export type LoginHistoryWithUser = Prisma.LoginHistoryGetPayload<{
  include: { user: { select: { id: true; name: true; email: true } } };
}>;

/**
 * Login History Repository
 * Data access layer for login_history table operations.
 */
export class LoginHistoryRepository {
  /**
   * Build the Prisma where clause from optional list filters.
   *
   * @param filter - Optional user, status, and date-range filters
   * @returns Prisma where input for login history queries
   */
  private buildWhere(filter?: LoginHistoryFilter): Prisma.LoginHistoryWhereInput {
    const where: Prisma.LoginHistoryWhereInput = {};

    if (filter?.userId !== undefined) {
      where.userId = filter.userId;
    }

    if (filter?.status !== undefined) {
      where.status = filter.status;
    }

    if (filter?.from || filter?.to) {
      where.loginTime = {};
      if (filter.from) {
        where.loginTime.gte = filter.from;
      }
      if (filter.to) {
        where.loginTime.lte = filter.to;
      }
    }

    return where;
  }

  /**
   * Record a single login attempt (success or failure).
   *
   * @param data - Login attempt payload (user, status, device)
   * @returns The created LoginHistory row
   */
  async create(data: CreateLoginHistoryInput): Promise<LoginHistory> {
    try {
      return await prisma.loginHistory.create({
        data: {
          userId: data.userId ?? null,
          status: data.status,
          loginDevice: data.loginDevice ?? null,
          loginTime: unixTimestamp(),
        },
      });
    } catch (error) {
      logger.error({ error }, 'Error creating login history record:');
      throw error;
    }
  }

  /**
   * Find login history records with pagination (newest first).
   * Includes related user id/name/email for list display.
   *
   * @param page - Page number (1-based)
   * @param limit - Page size
   * @param filter - Optional list filters
   * @returns Paginated data with total count and page metadata
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: LoginHistoryFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = this.buildWhere(filter);

      const [data, total] = await Promise.all([
        prisma.loginHistory.findMany({
          where,
          skip,
          take: limit,
          orderBy: { loginTime: 'desc' },
          include: { user: { select: { id: true, name: true, email: true } } },
        }),
        prisma.loginHistory.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding login history with pagination:');
      throw error;
    }
  }
}

/**
 * Singleton repository instance used across the application.
 */
const loginHistoryRepository = new LoginHistoryRepository();

export default loginHistoryRepository;
