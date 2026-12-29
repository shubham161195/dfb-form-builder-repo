
import type { LoginHistory, UserMaster } from '@prisma/client';
import type { LoginStatus } from '@application/databases/prisma/sqlite-enums';
import { formatDate } from '@application/helpers/date.helper';

/**
 * A login-history record optionally joined with minimal user fields.
 */
type LoginHistoryRecord = LoginHistory & {
  user?: Pick<UserMaster, 'id' | 'name' | 'email'> | null;
};

/**
 * Map Prisma LoginStatus enum to the lowercase API status value.
 *
 * @param status - Prisma LoginStatus (SUCCESS | FAILED)
 * @returns API status string (`success` | `failed`)
 */
function toApiStatus(status: LoginStatus): 'success' | 'failed' {
  return status === 'FAILED' ? 'failed' : 'success';
}

/**
 * Login History Response DTO
 * Maps Prisma camelCase fields to snake_case API response fields.
 */
export class LoginHistoryResponseDTO {
  id: number;
  user_id: number | null;
  user_name: string | null;
  login_time: string;
  status: 'success' | 'failed';
  login_device: string | null;

  /**
   * Build a response DTO from a login-history record (with optional user join).
   *
   * @param record - Login history row, optionally including related user
   */
  constructor(record: LoginHistoryRecord) {
    this.id = record.id;
    this.user_id = record.userId;
    this.user_name = record.user?.name ?? null;
    this.login_time = formatDate(record.loginTime);
    this.status = toApiStatus(record.status);
    this.login_device = record.loginDevice;
  }

  /**
   * Create a DTO from a single model record.
   *
   * @param record - Login history record
   * @returns LoginHistoryResponseDTO instance
   */
  static fromModel(record: LoginHistoryRecord): LoginHistoryResponseDTO {
    return new LoginHistoryResponseDTO(record);
  }

  /**
   * Create DTOs from a list of model records.
   *
   * @param records - Array of login history records
   * @returns Array of LoginHistoryResponseDTO instances
   */
  static fromModels(records: LoginHistoryRecord[]): LoginHistoryResponseDTO[] {
    return records.map((record) => LoginHistoryResponseDTO.fromModel(record));
  }
}