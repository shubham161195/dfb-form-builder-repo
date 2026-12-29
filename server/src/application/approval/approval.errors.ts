import { AppError } from '@application/errors/AppError';

export class ApprovalError extends AppError {
  constructor(message: string, statusCode = 400, details?: string) {
    super(message, statusCode, true, details);
  }
}
