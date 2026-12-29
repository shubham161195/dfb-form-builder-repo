import { UserRole } from '@constants/user.constants';
import {
  resolveAccessibleBranchIds,
  assertBranchAccessible,
} from '@application/helpers/branch-access.helper';
import userRepository from '@repositories/user.repository';
import branchMasterRepository from '@repositories/branch-master.repository';

jest.mock('@repositories/user.repository');
jest.mock('@repositories/branch-master.repository');

const mockedUser = userRepository as jest.Mocked<typeof userRepository>;
const mockedBranch = branchMasterRepository as jest.Mocked<typeof branchMasterRepository>;

describe('branch-access.helper', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns ALL for super_admin', async () => {
    await expect(
      resolveAccessibleBranchIds(1, UserRole.SUPER_ADMIN)
    ).resolves.toBe('ALL');
    expect(mockedUser.getUserBranches).not.toHaveBeenCalled();
  });

  it('unions assigned and created ids for normal users', async () => {
    mockedUser.getUserBranches.mockResolvedValue([
      { branchId: 1 },
      { branchId: 2 },
    ] as any);
    mockedBranch.findIdsCreatedByUser.mockResolvedValue([2, 3]);

    await expect(resolveAccessibleBranchIds(9, UserRole.USER)).resolves.toEqual(
      expect.arrayContaining([1, 2, 3])
    );
  });

  it('assertBranchAccessible throws when outside set', () => {
    expect(() => assertBranchAccessible(9, [1, 2])).toThrow(/not found/i);
  });

  it('assertBranchAccessible allows ALL', () => {
    expect(() => assertBranchAccessible(99, 'ALL')).not.toThrow();
  });
});
