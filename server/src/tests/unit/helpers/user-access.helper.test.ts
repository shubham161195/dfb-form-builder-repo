import {
  userOverlapsBranchScope,
  assertUserInBranchScope,
} from '@application/helpers/user-access.helper';

describe('user-access.helper', () => {
  it('ALL scope always overlaps', () => {
    expect(userOverlapsBranchScope({ branchId: null, branches: [] }, 'ALL')).toBe(true);
  });

  it('matches primary branch', () => {
    expect(userOverlapsBranchScope({ branchId: 3, branches: [] }, [1, 3])).toBe(true);
  });

  it('matches UserBranch assignment', () => {
    expect(userOverlapsBranchScope({ branchId: null, branches: [{ branchId: 7 }] }, [7])).toBe(
      true
    );
  });

  it('hides users with no branches', () => {
    expect(userOverlapsBranchScope({ branchId: null, branches: [] }, [1])).toBe(false);
  });

  it('assert throws not-found when out of scope', () => {
    expect(() => assertUserInBranchScope({ id: 9, branchId: 2, branches: [] }, [1])).toThrow(
      'User with id 9 not found'
    );
  });
});
