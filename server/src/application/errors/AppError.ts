export const errorCodeFromStatus = (statusCode: number): string => {
  const map: Record<number, string> = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    422: 'VALIDATION_ERROR',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_SERVER_ERROR',
    501: 'NOT_IMPLEMENTED',
    503: 'SERVICE_UNAVAILABLE',
  };
  return map[statusCode] ?? 'INTERNAL_SERVER_ERROR';
};

export class AppError extends Error {
  public readonly errorCode: string;

  constructor(
    message: string,
    public statusCode: number = 500,
    public isOperational: boolean = true,
    public details?: string,
    errorCode?: string
  ) {
    super(message);
    this.name = this.constructor.name;
    this.errorCode = errorCode ?? errorCodeFromStatus(statusCode);
    Error.captureStackTrace(this, this.constructor);
  }
}
