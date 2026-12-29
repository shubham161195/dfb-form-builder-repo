import {
  buildRequestContext,
  buildServerContext,
  buildErrorLogPayload,
} from '@application/utils/errorContext.util';
import { InternalServerException } from '@application/errors';

describe('error context', () => {
  it('sanitizes body and captures request fields', () => {
    const req = {
      requestId: 'r1',
      method: 'POST',
      originalUrl: '/api/v1/users?x=1',
      path: '/api/v1/users',
      route: { path: '/' },
      query: { x: '1' },
      params: { id: '9' },
      body: { password: 'secret', name: 'a' },
      ip: '192.168.1.10',
      headers: { 'user-agent': 'jest' },
      user: { id: 101 },
    } as any;
    const ctx = buildRequestContext(req, { statusCode: 500, responseTimeMs: 12 });
    expect(ctx.requestId).toBe('r1');
    expect(ctx.userId).toBe(101);
    expect(ctx.body).toEqual({ password: '[Redacted]', name: 'a' });
    expect(ctx.ip).toBe('192.168.1.10');
    expect(ctx.method).toBe('POST');
    expect(ctx.url).toBe('/api/v1/users?x=1');
    expect(ctx.route).toBe('/');
    expect(ctx.userAgent).toBe('jest');
    expect(ctx.statusCode).toBe(500);
    expect(ctx.responseTimeMs).toBe(12);
  });

  it('falls back to x-forwarded-for and "unknown" requestId', () => {
    const req = {
      method: 'GET',
      originalUrl: '/x',
      path: '/x',
      query: {},
      params: {},
      headers: { 'x-forwarded-for': '10.0.0.1, 10.0.0.2' },
    } as any;
    const ctx = buildRequestContext(req);
    expect(ctx.ip).toBe('10.0.0.1');
    expect(ctx.requestId).toBe('unknown');
    expect(ctx.userId).toBeUndefined();
  });

  it('includes server metrics', () => {
    const server = buildServerContext();
    expect(server.pid).toBe(process.pid);
    expect(server.nodeVersion).toBe(process.version);
    expect(server.memory).toEqual(expect.objectContaining({ rss: expect.any(Number) }));
    expect(server.env).toBe(process.env.NODE_ENV);
    expect(server.hostname).toEqual(expect.any(String));
    expect(typeof server.uptime).toBe('number');
    expect(server.appVersion).toEqual(expect.any(String));
  });

  it('merges stack location into log payload', () => {
    const err = new InternalServerException('Cannot read id');
    err.stack = `Error: Cannot read id\n    at createUser (src/application/services/user.service.ts:148:22)`;
    const payload = buildErrorLogPayload(err);
    expect(payload.file).toContain('user.service.ts');
    expect(payload.line).toBe(148);
    expect(payload.column).toBe(22);
    expect(payload.function).toBe('createUser');
    expect(payload.message).toBe('Cannot read id');
    expect(payload.memory).toEqual(expect.objectContaining({ rss: expect.any(Number) }));
  });

  it('merges request context into the log payload when a request is provided', () => {
    const err = new InternalServerException('boom');
    const req = {
      requestId: 'r9',
      method: 'GET',
      originalUrl: '/api/v1/x',
      path: '/api/v1/x',
      query: {},
      params: {},
      headers: {},
      ip: '1.1.1.1',
      user: { id: 5 },
    } as any;
    const payload = buildErrorLogPayload(err, req);
    expect(payload.requestId).toBe('r9');
    expect(payload.method).toBe('GET');
    expect(payload.url).toBe('/api/v1/x');
    expect(payload.user).toBe(5);
    expect(payload.ip).toBe('1.1.1.1');
  });
});
