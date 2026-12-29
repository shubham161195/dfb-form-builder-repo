jest.mock('@config/logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
    fatal: jest.fn(),
    info: jest.fn(),
    flush: jest.fn(),
  },
}));

import { errorHandler, notFoundHandler } from '@middleware/errorHandler';
import { logger } from '@config/logger';
import { NotFoundException } from '@application/errors';
import { ZodError, z } from 'zod';

const mockRes = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('errorHandler', () => {
  it('returns standard envelope for AppError', () => {
    const req: any = { path: '/api/v1/users', requestId: 'rid', method: 'GET' };
    const res = mockRes();
    errorHandler(new NotFoundException('gone'), req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 404,
        errorCode: 'NOT_FOUND',
        message: 'gone',
        requestId: 'rid',
        path: '/api/v1/users',
      })
    );
  });

  it('classifies ZodError and logs warn for 4xx', () => {
    const req: any = { path: '/api', requestId: 'r', method: 'POST', body: {} };
    const res = mockRes();
    let zodErr: ZodError;
    try {
      z.object({ a: z.string() }).parse({});
    } catch (e) {
      zodErr = e as ZodError;
    }
    errorHandler(zodErr!, req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(422);
    expect(logger.warn).toHaveBeenCalled();
  });

  it('logs error for 5xx', () => {
    const req: any = { path: '/api', requestId: 'r', method: 'GET' };
    const res = mockRes();
    errorHandler(new Error('boom'), req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(logger.error).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ errorCode: 'INTERNAL_SERVER_ERROR', success: false })
    );
  });
});

describe('notFoundHandler', () => {
  it('returns NOT_FOUND envelope', () => {
    const req: any = { path: '/missing', requestId: 'r' };
    const res = mockRes();
    notFoundHandler(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ errorCode: 'NOT_FOUND', success: false })
    );
  });
});
