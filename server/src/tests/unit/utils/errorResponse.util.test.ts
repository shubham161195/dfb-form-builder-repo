import { formatErrorResponse } from '@application/utils/errorResponse.util';
import { NotFoundException } from '@application/errors';

describe('formatErrorResponse', () => {
  it('builds the standard envelope', () => {
    const body = formatErrorResponse(new NotFoundException('missing'), {
      path: '/api/v1/users',
      requestId: 'req-1',
    } as any);
    expect(body).toEqual({
      success: false,
      statusCode: 404,
      errorCode: 'NOT_FOUND',
      message: 'missing',
      requestId: 'req-1',
      timestamp: expect.any(String),
      path: '/api/v1/users',
    });
  });

  it('includes parsed errors when details are JSON', () => {
    const body = formatErrorResponse(
      new NotFoundException('x', JSON.stringify([{ field: 'id' }])),
      { path: '/', requestId: 'r' } as any
    );
    // ValidationException preferred in real use; details still optional on envelope:
    expect(body.errors).toEqual([{ field: 'id' }]);
  });

  it('falls back to "unknown" when requestId is missing', () => {
    const body = formatErrorResponse(new NotFoundException('missing'), {
      path: '/api/v1/users',
    } as any);
    expect(body.requestId).toBe('unknown');
  });

  it('prefers explicit errors argument over parsed details', () => {
    const body = formatErrorResponse(
      new NotFoundException('x', JSON.stringify([{ field: 'id' }])),
      { path: '/', requestId: 'r' } as any,
      [{ field: 'override' }]
    );
    expect(body.errors).toEqual([{ field: 'override' }]);
  });

  it('omits errors when details are not JSON', () => {
    const body = formatErrorResponse(new NotFoundException('x', 'not-json'), {
      path: '/',
      requestId: 'r',
    } as any);
    expect(body.errors).toBeUndefined();
  });
});
