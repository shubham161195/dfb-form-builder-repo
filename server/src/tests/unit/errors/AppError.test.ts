import {
  AppError,
  BadRequestException,
  ValidationException,
  errorCodeFromStatus,
} from '@application/errors';

describe('AppError hierarchy', () => {
  it('defaults errorCode from statusCode', () => {
    const err = new AppError('boom', 404);
    expect(err.errorCode).toBe('NOT_FOUND');
    expect(err.statusCode).toBe(404);
    expect(err.isOperational).toBe(true);
  });

  it('maps known statuses via errorCodeFromStatus', () => {
    expect(errorCodeFromStatus(401)).toBe('UNAUTHORIZED');
    expect(errorCodeFromStatus(503)).toBe('SERVICE_UNAVAILABLE');
    expect(errorCodeFromStatus(418)).toBe('INTERNAL_SERVER_ERROR');
  });

  it('BadRequestException sets 400 and BAD_REQUEST', () => {
    const err = new BadRequestException('bad');
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.errorCode).toBe('BAD_REQUEST');
  });

  it('ValidationException sets 422 and optional details', () => {
    const err = new ValidationException('invalid', JSON.stringify([{ field: 'email' }]));
    expect(err.statusCode).toBe(422);
    expect(err.errorCode).toBe('VALIDATION_ERROR');
    expect(err.details).toContain('email');
  });
});
