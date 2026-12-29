
import { logger } from '@config/logger';
import { LoginHistoryResponseDTO } from '@dtos/login-history.dto';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { AuthenticatedRequest, getErrorMessage } from '@interfaces/common.interface';
import loginHistoryService from '@services/login-history.service';
import { LoginStatus } from '@application/databases/prisma/sqlite-enums';
import { Response } from 'express';

/**
 * Login History Controller
 * Handles HTTP requests for the read-only login audit trail.
 * Does not expose create/update/delete — history is written only by auth.
 */
class LoginHistoryController {
  /**
   * Method to retrieve login history with optional filtering and pagination.
   * Reads validated query params, calls the service, and returns DTOs.
   *
   * @param req - Authenticated request with query filters
   * @param res - Express response
   *
   * @returns Object containing the list of login-history records and pagination info
   */
  async findAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        page = 1,
        per_page,
        user_id,
        status,
        from,
        to,
      } = req.query as Record<string, string | undefined>;

      const result = await loginHistoryService.findAll({
        page: Number(page),
        limit: Number(per_page ?? 10),
        userId: user_id ? Number(user_id) : undefined,
        status: status ? (status.toUpperCase() as LoginStatus) : undefined,
        from: from ? toUnixTimestamp(from) : undefined,
        to: to ? toUnixTimestamp(to) : undefined,
      });

      res.sendSuccess(
        {
          data: LoginHistoryResponseDTO.fromModels(result.data),
          pagination: result.pagination,
        },
        'Login history retrieved successfully'
      );
    } catch (error: unknown) {
      logger.error({ error: error }, 'Error in findAll login history controller:');
      res.sendServerError(getErrorMessage(error) || 'Failed to retrieve login history');
    }
  }
}

export default new LoginHistoryController();
