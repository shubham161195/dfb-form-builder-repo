import {
  BranchLocationLookup,
  validateBranchLocationChain,
} from '@application/helpers/branch-location.helper';

describe('validateBranchLocationChain', () => {
  const lookup: jest.Mocked<BranchLocationLookup> = {
    findState: jest.fn(),
    findDistrict: jest.fn(),
    findCity: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects a missing state', async () => {
    lookup.findState.mockResolvedValue(null);

    await expect(validateBranchLocationChain(1, 2, 3, lookup)).rejects.toThrow(
      'State with id 1 not found or inactive'
    );
    expect(lookup.findDistrict).not.toHaveBeenCalled();
    expect(lookup.findCity).not.toHaveBeenCalled();
  });

  it('rejects a district belonging to another state', async () => {
    lookup.findState.mockResolvedValue({ id: 1 });
    lookup.findDistrict.mockResolvedValue({ id: 2, stateId: 99 });

    await expect(validateBranchLocationChain(1, 2, 3, lookup)).rejects.toThrow(
      'District 2 does not belong to state 1'
    );
    expect(lookup.findCity).not.toHaveBeenCalled();
  });

  it('rejects a city belonging to another district', async () => {
    lookup.findState.mockResolvedValue({ id: 1 });
    lookup.findDistrict.mockResolvedValue({ id: 2, stateId: 1 });
    lookup.findCity.mockResolvedValue({ id: 3, districtId: 99 });

    await expect(validateBranchLocationChain(1, 2, 3, lookup)).rejects.toThrow(
      'City 3 does not belong to district 2'
    );
  });

  it('accepts an active approved location chain', async () => {
    lookup.findState.mockResolvedValue({ id: 1 });
    lookup.findDistrict.mockResolvedValue({ id: 2, stateId: 1 });
    lookup.findCity.mockResolvedValue({ id: 3, districtId: 2 });

    await expect(validateBranchLocationChain(1, 2, 3, lookup)).resolves.toBeUndefined();
  });
});
