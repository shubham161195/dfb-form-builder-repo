import roTypesRepository from '@repositories/ro-types.repository';
import roOwnershipTypeRepository from '@repositories/ro-ownership-type.repository';
import menuCardRepository from '@repositories/menu-card.repository';

export type BranchRelationIds = {
  roTypeId?: number | null;
  roOwnershipTypeId?: number | null;
  menuCardId?: number | null;
};

export type BranchRelationLookup = {
  findRoType(id: number): Promise<{ id: number } | null>;
  findRoOwnershipType(id: number): Promise<{ id: number } | null>;
  findMenuCard(id: number): Promise<{ id: number } | null>;
};

/**
 * Default repository-backed lookup for branch relation validation.
 *
 * Uses unscoped repository methods so any existing record (any operational or
 * approval status) satisfies FK existence when an id is provided.
 */
export const branchRelationRepositoryLookup: BranchRelationLookup = {
  findRoType: (id) => roTypesRepository.findByIdUnscoped(id),
  findRoOwnershipType: (id) => roOwnershipTypeRepository.findByIdUnscoped(id),
  findMenuCard: (id) => menuCardRepository.findByIdUnscoped(id),
};

/**
 * Validate that optional branch relation FK ids exist when provided.
 *
 * @param ids
 * @param lookup
 */
export async function validateBranchRelationIds(
  ids: BranchRelationIds,
  lookup: BranchRelationLookup = branchRelationRepositoryLookup
): Promise<void> {
  if (ids.roTypeId != null) {
    const row = await lookup.findRoType(ids.roTypeId);
    if (!row) throw new Error(`RO type with id ${ids.roTypeId} not found`);
  }
  if (ids.roOwnershipTypeId != null) {
    const row = await lookup.findRoOwnershipType(ids.roOwnershipTypeId);
    if (!row) throw new Error(`RO ownership type with id ${ids.roOwnershipTypeId} not found`);
  }
  if (ids.menuCardId != null) {
    const row = await lookup.findMenuCard(ids.menuCardId);
    if (!row) throw new Error(`Menu card with id ${ids.menuCardId} not found`);
  }
}
