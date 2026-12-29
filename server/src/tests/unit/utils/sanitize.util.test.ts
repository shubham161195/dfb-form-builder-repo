import { maskSensitiveData, sanitizeRequestBody } from '@application/utils/sanitize.util';

describe('sanitize', () => {
  it('masks nested sensitive keys case-insensitively', () => {
    const input = {
      username: 'alice',
      password: 'secret',
      nested: { otp: '123456', pin: '99', safe: true },
      accessToken: 'tok',
      refreshToken: 'ref',
      authorization: 'Bearer x',
      cookie: 'sid=1',
      creditCard: '4111111111111111',
      cvv: '123',
      apiKey: 'k',
      secret: 's',
    };
    const out = sanitizeRequestBody(input) as Record<string, unknown>;
    expect(out.username).toBe('alice');
    expect(out.password).toBe('[Redacted]');
    expect((out.nested as Record<string, unknown>).otp).toBe('[Redacted]');
    expect((out.nested as Record<string, unknown>).safe).toBe(true);
    expect(out.accessToken).toBe('[Redacted]');
    expect(out.cvv).toBe('[Redacted]');
  });

  it('masks Authorization header objects', () => {
    const headers = maskSensitiveData({
      authorization: 'Bearer abc',
      'content-type': 'application/json',
    }) as Record<string, unknown>;
    expect(headers.authorization).toBe('[Redacted]');
    expect(headers['content-type']).toBe('application/json');
  });

  it('handles arrays and non-objects', () => {
    expect(sanitizeRequestBody(null)).toBeNull();
    expect(sanitizeRequestBody([{ password: 'x' }])).toEqual([{ password: '[Redacted]' }]);
  });
});
