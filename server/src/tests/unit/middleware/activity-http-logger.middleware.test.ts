import { Request, Response } from 'express';

import {
  activityHttpLogger,
  HTTP_ACTIVITY_PLAIN_RESPONSE_KEY,
} from '@middleware/activity-http-logger.middleware';
import { logActivity } from '@helpers/activity-log.helper';

jest.mock('@helpers/activity-log.helper', () => ({
  logActivity: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/config', () => ({
  config: {
    logging: {
      http: { enabled: true },
    },
  },
}));

const mockedLogActivity = logActivity as jest.MockedFunction<typeof logActivity>;

function createMockRes() {
  const listeners: Record<string, Array<() => void>> = {};
  const res = {
    statusCode: 200,
    locals: {} as Record<string, unknown>,
    json: jest.fn(function json(this: Response, body: unknown) {
      return body;
    }),
    send: jest.fn(function send(this: Response, body: unknown) {
      return body;
    }),
    on: jest.fn((event: string, cb: () => void) => {
      listeners[event] = listeners[event] || [];
      listeners[event].push(cb);
      return res;
    }),
    emitFinish() {
      for (const cb of listeners.finish || []) {
        cb();
      }
    },
  };
  return res;
}

describe('activityHttpLogger', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('logs HTTP_REQUEST then HTTP_RESPONSE on finish with sanitized body', () => {
    const req = {
      method: 'POST',
      originalUrl: '/api/v1/users',
      url: '/api/v1/users',
      path: '/api/v1/users',
      query: {},
      params: {},
      headers: { 'user-agent': 'jest' },
      body: { request_data: 'encrypted-token' },
      requestId: 'req-1',
      user: { userId: 7 },
      socket: { remoteAddress: '127.0.0.1' },
    } as unknown as Request;

    const res = createMockRes();
    const next = jest.fn();

    activityHttpLogger(req, res as unknown as Response, next);

    expect(next).toHaveBeenCalled();
    // Deferred until finish so route decrypt can run first
    expect(mockedLogActivity).not.toHaveBeenCalled();

    // Simulate decrypt middleware replacing body
    req.body = { email: 'a@b.com', password: 'secret' };

    res.json({ success: true, message: 'ok' });
    res.statusCode = 201;
    res.emitFinish();

    expect(mockedLogActivity).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        action: 'HTTP_REQUEST',
        module: 'http',
        message: 'POST /api/v1/users',
        data: expect.objectContaining({
          requestId: 'req-1',
          body: expect.objectContaining({ password: '***' }),
        }),
      })
    );

    expect(mockedLogActivity).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        action: 'HTTP_RESPONSE',
        module: 'http',
        actorId: 7,
        message: 'POST /api/v1/users 201',
        level: 'info',
        data: expect.objectContaining({
          statusCode: 201,
          body: { success: true, message: 'ok' },
        }),
      })
    );
  });

  it('prefers plaintext response stored by encrypt middleware', () => {
    const req = {
      method: 'POST',
      originalUrl: '/api/v1/auth/login',
      url: '/api/v1/auth/login',
      path: '/api/v1/auth/login',
      query: {},
      params: {},
      headers: {},
      body: { email: 'a@b.com' },
      requestId: 'req-2',
      socket: {},
    } as unknown as Request;

    const res = createMockRes();
    const next = jest.fn();
    const plain = { success: true, message: 'Login ok', data: { accessToken: 'abc', userId: 1 } };

    activityHttpLogger(req, res as unknown as Response, next);

    res.locals[HTTP_ACTIVITY_PLAIN_RESPONSE_KEY] = plain;
    res.json({ success: true, message: 'Login ok', response_data: 'ciphertext' });
    res.emitFinish();

    expect(mockedLogActivity).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'HTTP_RESPONSE',
        data: expect.objectContaining({
          body: {
            success: true,
            message: 'Login ok',
            data: { accessToken: '***', userId: 1 },
          },
        }),
      })
    );
  });

  it('skips health checks', () => {
    const req = {
      method: 'GET',
      originalUrl: '/health',
      url: '/health',
      path: '/health',
      headers: {},
      socket: {},
    } as unknown as Request;
    const res = createMockRes();
    const next = jest.fn();

    activityHttpLogger(req, res as unknown as Response, next);

    expect(next).toHaveBeenCalled();
    expect(mockedLogActivity).not.toHaveBeenCalled();
  });

  it('uses warn/error levels for 4xx/5xx', () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/v1/x',
      url: '/api/v1/x',
      path: '/api/v1/x',
      query: {},
      params: {},
      headers: {},
      body: {},
      requestId: 'r2',
      socket: {},
    } as unknown as Request;
    const res = createMockRes();
    const next = jest.fn();

    activityHttpLogger(req, res as unknown as Response, next);
    res.statusCode = 500;
    res.emitFinish();

    expect(mockedLogActivity).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'HTTP_RESPONSE',
        level: 'error',
        message: 'GET /api/v1/x 500',
      })
    );
  });
});
