import loginHistoryRepository, {
  LoginHistoryFilter,
} from '@repositories/login-history.repository';
import { LoginStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';

/**
 * Input for recording a login attempt from the auth flow.
 */
export interface RecordLoginInput {
  userId?: number | null;
  status: LoginStatus;
  loginDevice?: string | null;
}

/**
 * Params accepted by the login-history list endpoint / service.
 */
export interface FindAllLoginHistoryParams {
  page: number;
  limit: number;
  userId?: number;
  status?: LoginStatus;
  from?: number;
  to?: number;
}

/**
 * Login History Service
 * Business logic for recording and retrieving the login audit trail.
 * Auth calls `record()`; the admin API calls `findAll()`.
 */
class LoginHistoryService {
  /**
   * Record a login attempt.
   * Best-effort: any failure is logged and swallowed so an audit-log problem
   * can never break the authentication flow that calls it.
   *
   * @param input - User id (nullable), status, and optional device string
   * @returns void
   */
  async record(input: RecordLoginInput): Promise<void> {
    try {
      await loginHistoryRepository.create(input);
    } catch (error) {
      logger.error({ error }, 'Failed to record login history');
    }
  }

  /**
   * Retrieve login history with pagination and optional filters.
   * Maps repository result into the standard API pagination envelope.
   *
   * @param params - Page, limit, and optional user/status/date filters
   * @returns Object containing data rows and pagination metadata
   */
  async findAll(params: FindAllLoginHistoryParams) {
    const filter: LoginHistoryFilter = {
      userId: params.userId,
      status: params.status,
      from: params.from,
      to: params.to,
    };

    const result = await loginHistoryRepository.findWithPagination(
      params.page,
      params.limit,
      filter
    );

    return {
      data: result.data,
      pagination: {
        page: result.page,
        per_page: result.limit,
        total_records: result.total,
        total_pages: result.pages,
      },
    };
  }
}

export default new LoginHistoryService();
