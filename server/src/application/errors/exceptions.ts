import { AppError } from './AppError';

export class BadRequestException extends AppError {
  constructor(message = 'Bad request', details?: string) {
    super(message, 400, true, details, 'BAD_REQUEST');
  }
}

export class UnauthorizedException extends AppError {
  constructor(message = 'Unauthorized', details?: string) {
    super(message, 401, true, details, 'UNAUTHORIZED');
  }
}

export class ForbiddenException extends AppError {
  constructor(message = 'Forbidden', details?: string) {
    super(message, 403, true, details, 'FORBIDDEN');
  }
}

export class NotFoundException extends AppError {
  constructor(message = 'Not found', details?: string) {
    super(message, 404, true, details, 'NOT_FOUND');
  }
}

export class ConflictException extends AppError {
  constructor(message = 'Conflict', details?: string) {
    super(message, 409, true, details, 'CONFLICT');
  }
}

export class ValidationException extends AppError {
  constructor(message = 'Validation failed', details?: string) {
    super(message, 422, true, details, 'VALIDATION_ERROR');
  }
}

export class InternalServerException extends AppError {
  constructor(message = 'Internal Server Error', details?: string) {
    super(message, 500, true, details, 'INTERNAL_SERVER_ERROR');
  }
}

export class ServiceUnavailableException extends AppError {
  constructor(message = 'Service unavailable', details?: string) {
    super(message, 503, true, details, 'SERVICE_UNAVAILABLE');
  }
}
