import type { BranchAccessScope } from '@application/helpers/branch-access.helper';

export type UserBranchScopeSource = {
  id?: number;
  branchId: number | null;
  branches?: { branchId: number }[];
};

/**
 * Return whether a user overlaps the caller's branch access scope.
 *
 * @param user
 * @param scope
 * @returns true when the user is visible within scope
 */
export function userOverlapsBranchScope(
  user: UserBranchScopeSource,
  scope: BranchAccessScope
): boolean {
  if (scope === 'ALL') {
    return true;
  }
  if (user.branchId !== null && scope.includes(user.branchId)) {
    return true;
  }
  return (user.branches ?? []).some((row) => scope.includes(row.branchId));
}

/**
 * Throw when a user is outside the caller's branch access scope.
 *
 * @param user
 * @param scope
 */
export function assertUserInBranchScope(
  user: UserBranchScopeSource,
  scope: BranchAccessScope
): void {
  if (userOverlapsBranchScope(user, scope)) {
    return;
  }
  throw new Error(`User with id ${user.id ?? '?'} not found`);
}
