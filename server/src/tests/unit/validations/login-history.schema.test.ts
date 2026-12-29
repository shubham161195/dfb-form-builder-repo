import { listLoginHistorySchema } from '@application/validations/login-history.schema';

describe('listLoginHistorySchema', () => {
  it('accepts empty query and applies pagination defaults', () => {
    const result = listLoginHistorySchema.parse({
      query: {},
    });

    expect(result.query.page).toBe(1);
    expect(result.query.per_page).toBe(10);
  });

  it('accepts optional filters and limit alias for per_page', () => {
    const result = listLoginHistorySchema.parse({
      query: {
        user_id: '12',
        status: 'failed',
        from: '2026-07-01T00:00:00.000Z',
        to: '2026-07-31T23:59:59.000Z',
        page: '2',
        limit: '25',
      },
    });

    expect(result.query).toMatchObject({
      user_id: 12,
      status: 'failed',
      from: '2026-07-01T00:00:00.000Z',
      to: '2026-07-31T23:59:59.000Z',
      page: 2,
      per_page: 25,
    });
  });

  it('rejects invalid status', () => {
    expect(() =>
      listLoginHistorySchema.parse({ query: { status: 'pending' } })
    ).toThrow();
  });

  it('rejects non-positive user_id', () => {
    expect(() =>
      listLoginHistorySchema.parse({ query: { user_id: '0' } })
    ).toThrow();
  });

  it('rejects invalid from datetime', () => {
    expect(() =>
      listLoginHistorySchema.parse({ query: { from: '2026-07-01' } })
    ).toThrow();
  });
});
