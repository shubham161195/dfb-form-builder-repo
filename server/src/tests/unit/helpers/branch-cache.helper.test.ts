import { buildBranchListCacheKey } from '@application/helpers/branch-cache.helper';

describe('branch-cache.helper', () => {
  it('separates list cache entries by user and access scope', () => {
    const base = { page: 1, limit: 10 };

    const firstUser = buildBranchListCacheKey({
      ...base,
      userId: 7,
      accessScope: 'scoped',
    });
    const secondUser = buildBranchListCacheKey({
      ...base,
      userId: 8,
      accessScope: 'scoped',
    });
    const allAccess = buildBranchListCacheKey({
      ...base,
      userId: 7,
      accessScope: 'all',
    });

    expect(firstUser).not.toBe(secondUser);
    expect(firstUser).not.toBe(allAccess);
    expect(JSON.parse(firstUser)).toEqual(
      expect.objectContaining({ userId: 7, accessScope: 'scoped' })
    );
  });
});
