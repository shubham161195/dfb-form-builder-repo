import cityMasterRepository from '@repositories/city-master.repository';
import districtMasterRepository from '@repositories/district-master.repository';
import stateMasterRepository from '@repositories/state-master.repository';
import { CityStatus, DistrictStatus, StateStatus } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { withApprovedOnly } from '@application/helpers/record-approval.helper';

type StateLocationRecord = { id: number };
type DistrictLocationRecord = { id: number; stateId: number | null };
type CityLocationRecord = { id: number; districtId: number | null };

export interface BranchLocationLookup {
  findState(id: number): Promise<StateLocationRecord | null>;
  findDistrict(id: number): Promise<DistrictLocationRecord | null>;
  findCity(id: number): Promise<CityLocationRecord | null>;
}

/**
 * Default repository-backed lookup for branch location validation.
 */
export const branchLocationRepositoryLookup: BranchLocationLookup = {
  findState: (id) => stateMasterRepository.findById(id),
  findDistrict: (id) => districtMasterRepository.findById(id),
  findCity: (id) => cityMasterRepository.findById(id),
};

/**
 * Build a transaction-scoped lookup that reads only approved active locations.
 *
 * @param tx
 * @returns branch location lookup backed by the transaction client
 */
export function createBranchLocationTransactionLookup(
  tx: ApprovalTransactionClient
): BranchLocationLookup {
  return {
    findState: (id) =>
      tx.stateMaster.findFirst({
        where: withApprovedOnly({ id, status: StateStatus.ACTIVE }),
        select: { id: true },
      }),
    findDistrict: (id) =>
      tx.districtMaster.findFirst({
        where: withApprovedOnly({ id, status: DistrictStatus.ACTIVE }),
        select: { id: true, stateId: true },
      }),
    findCity: (id) =>
      tx.cityMaster.findFirst({
        where: withApprovedOnly({ id, status: CityStatus.ACTIVE }),
        select: { id: true, districtId: true },
      }),
  };
}

/**
 * Validate state, district, and city ids form an active approved hierarchy.
 *
 * @param stateId
 * @param districtId
 * @param cityId
 * @param lookup
 */
export async function validateBranchLocationChain(
  stateId: number,
  districtId: number,
  cityId: number,
  lookup: BranchLocationLookup = branchLocationRepositoryLookup
): Promise<void> {
  const state = await lookup.findState(stateId);
  if (!state) {
    throw new Error(`State with id ${stateId} not found or inactive`);
  }

  const district = await lookup.findDistrict(districtId);
  if (!district) {
    throw new Error(`District with id ${districtId} not found or inactive`);
  }
  if (district.stateId !== stateId) {
    throw new Error(`District ${districtId} does not belong to state ${stateId}`);
  }

  const city = await lookup.findCity(cityId);
  if (!city) {
    throw new Error(`City with id ${cityId} not found or inactive`);
  }
  if (city.districtId !== districtId) {
    throw new Error(`City ${cityId} does not belong to district ${districtId}`);
  }
}
