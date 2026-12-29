
import type { DistrictMaster } from '@prisma/client';
import type { DistrictStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';
import { StateSummaryDTO } from '@application/dtos/state.dto';

function toApiStatus(status: DistrictStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * District Response DTO
 */
export class DistrictResponseDTO {
  id: number;

  district_name: string;

  state_id: number | null;

  state: StateSummaryDTO | null;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  /**
   * Build a district response from a database record and optional pending approval.
   *
   * @param record
   * @param pendingApproval
   */
  constructor(record: DistrictMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.district_name = record.districtName;

    this.state_id = record.stateId;

    const withState = record as DistrictMaster & {
      state?: Parameters<typeof StateSummaryDTO.fromModel>[0] | null;
    };
    this.state = withState.state ? StateSummaryDTO.fromModel(withState.state) : null;

    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  /**
   * Map a district model to a response DTO.
   *
   * @param record
   * @param pendingApproval
   *
   * @returns district response DTO
   */
  static fromModel(
    record: DistrictMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): DistrictResponseDTO {
    return new DistrictResponseDTO(record, pendingApproval);
  }

  /**
   * Map multiple district models to response DTOs.
   *
   * @param records
   * @param pendingByEntityId
   *
   * @returns array of district response DTOs
   */
  static fromModels(
    records: DistrictMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): DistrictResponseDTO[] {
    return records.map((record) =>
      DistrictResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): DistrictResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      districtName: String(proposed.district_name ?? proposed.districtName ?? ''),

      stateId: (proposed.state_id as number | null | undefined) ??
        (proposed.stateId as number | null | undefined) ??
        null,

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as DistrictMaster;

    return DistrictResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: DistrictMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): DistrictResponseDTO[] {
    return [
      ...DistrictResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(DistrictResponseDTO.fromPendingCreate),
    ];
  }
}

/**
 * District Summary DTO
 */
export class DistrictSummaryDTO {
  id: number;

  district_name: string;


  /**
   * Build a district summary from a database record.
   *
   * @param record
   */
  constructor(record: DistrictMaster) {
    this.id = record.id;

    this.district_name = record.districtName;

  }

  /**
   * Map a district model to a summary DTO.
   *
   * @param record
   *
   * @returns district summary DTO
   */
  static fromModel(record: DistrictMaster): DistrictSummaryDTO {
    return new DistrictSummaryDTO(record);
  }

  /**
   * Map multiple district models to summary DTOs.
   *
   * @param records
   *
   * @returns array of district summary DTOs
   */
  static fromModels(records: DistrictMaster[]): DistrictSummaryDTO[] {
    return records.map((record) => DistrictSummaryDTO.fromModel(record));
  }
}
