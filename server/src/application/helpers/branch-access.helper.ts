import { UserRole } from '@constants/user.constants';
import userRepository from '@repositories/user.repository';
import branchMasterRepository from '@repositories/branch-master.repository';

export type BranchAccessScope = 'ALL' | number[];

/**
 * Resolve branch IDs the caller may access from role, assignments, and created branches.
 *
 * @param userId
 * @param role
 * @returns `'ALL'` for super admin or a deduplicated branch id list
 */
export async function resolveAccessibleBranchIds(
  userId: number,
  role: string | undefined
): Promise<BranchAccessScope> {
  if ((role as UserRole) === UserRole.SUPER_ADMIN) {
    return 'ALL';
  }

  const assigned = await userRepository.getUserBranches(userId);
  const created = await branchMasterRepository.findIdsCreatedByUser(userId);
  const ids = new Set<number>([
    ...assigned.map((row) => row.branchId),
    ...created,
  ]);
  return [...ids];
}

/**
 * Ensure a branch id is within the caller's resolved access scope.
 *
 * @param branchId
 * @param scope
 */
export function assertBranchAccessible(
  branchId: number,
  scope: BranchAccessScope
): void {
  if (scope === 'ALL') return;
  if (!scope.includes(branchId)) {
    throw new Error(`Branch with id ${branchId} not found`);
  }
}
