import {
  BranchRelationLookup,
  validateBranchRelationIds,
} from '@application/helpers/branch-relation.helper';

describe('validateBranchRelationIds', () => {
  const lookup: jest.Mocked<BranchRelationLookup> = {
    findRoType: jest.fn(),
    findRoOwnershipType: jest.fn(),
    findMenuCard: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('skips all checks when no ids are provided', async () => {
    await expect(validateBranchRelationIds({}, lookup)).resolves.toBeUndefined();
    expect(lookup.findRoType).not.toHaveBeenCalled();
    expect(lookup.findRoOwnershipType).not.toHaveBeenCalled();
    expect(lookup.findMenuCard).not.toHaveBeenCalled();
  });

  it('skips checks for null ids', async () => {
    await expect(
      validateBranchRelationIds(
        { roTypeId: null, roOwnershipTypeId: null, menuCardId: null },
        lookup
      )
    ).resolves.toBeUndefined();
    expect(lookup.findRoType).not.toHaveBeenCalled();
  });

  it('rejects when ro_type_id does not exist', async () => {
    lookup.findRoType.mockResolvedValue(null);

    await expect(validateBranchRelationIds({ roTypeId: 999 }, lookup)).rejects.toThrow(
      'RO type with id 999 not found'
    );
    expect(lookup.findRoOwnershipType).not.toHaveBeenCalled();
    expect(lookup.findMenuCard).not.toHaveBeenCalled();
  });

  it('rejects when ro_ownership_type_id does not exist', async () => {
    lookup.findRoType.mockResolvedValue({ id: 1 });
    lookup.findRoOwnershipType.mockResolvedValue(null);

    await expect(
      validateBranchRelationIds({ roTypeId: 1, roOwnershipTypeId: 999 }, lookup)
    ).rejects.toThrow('RO ownership type with id 999 not found');
    expect(lookup.findMenuCard).not.toHaveBeenCalled();
  });

  it('rejects when menu_card_id does not exist', async () => {
    lookup.findRoType.mockResolvedValue({ id: 1 });
    lookup.findRoOwnershipType.mockResolvedValue({ id: 2 });
    lookup.findMenuCard.mockResolvedValue(null);

    await expect(
      validateBranchRelationIds(
        { roTypeId: 1, roOwnershipTypeId: 2, menuCardId: 999 },
        lookup
      )
    ).rejects.toThrow('Menu card with id 999 not found');
  });

  it('accepts when all provided ids exist', async () => {
    lookup.findRoType.mockResolvedValue({ id: 1 });
    lookup.findRoOwnershipType.mockResolvedValue({ id: 2 });
    lookup.findMenuCard.mockResolvedValue({ id: 3 });

    await expect(
      validateBranchRelationIds(
        { roTypeId: 1, roOwnershipTypeId: 2, menuCardId: 3 },
        lookup
      )
    ).resolves.toBeUndefined();
  });
});
