
import type { CityMaster } from '@prisma/client';
import type { CityStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: CityStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * City Response DTO
 */
export class CityResponseDTO {
  id: number;

  name: string;

  district_id: number | null;


  district: {
    id: number;
    district_name?: string;
    district_code?: string;
  } | null;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  /**
   * Build a city response from a database record and optional pending approval.
   *
   * @param record
   * @param pendingApproval
   */
  constructor(record: CityMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;

    this.district_id = record.districtId;


    const _district = (record as any).district;
    this.district = _district
      ? {
          id: _district.id,
          district_name: _district.districtName,
          district_code: _district.districtCode,
        }
      : null;

    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  /**
   * Map a city model to a response DTO.
   *
   * @param record
   * @param pendingApproval
   *
   * @returns city response DTO
   */
  static fromModel(
    record: CityMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): CityResponseDTO {
    return new CityResponseDTO(record, pendingApproval);
  }

  /**
   * Map multiple city models to response DTOs.
   *
   * @param records
   * @param pendingByEntityId
   *
   * @returns array of city response DTOs
   */
  static fromModels(
    records: CityMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): CityResponseDTO[] {
    return records.map((record) =>
      CityResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): CityResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? proposed.name ?? ''),

      districtId: Number(proposed.district_id ?? proposed.districtId ?? 0),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as CityMaster;

    return CityResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: CityMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): CityResponseDTO[] {
    return [
      ...CityResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(CityResponseDTO.fromPendingCreate),
    ];
  }
}

/**
 * City Summary DTO
 */
export class CitySummaryDTO {
  id: number;

  name: string;


  /**
   * Build a city summary from a database record.
   *
   * @param record
   */
  constructor(record: CityMaster) {
    this.id = record.id;

    this.name = record.name;

  }

  /**
   * Map a city model to a summary DTO.
   *
   * @param record
   *
   * @returns city summary DTO
   */
  static fromModel(record: CityMaster): CitySummaryDTO {
    return new CitySummaryDTO(record);
  }

  /**
   * Map multiple city models to summary DTOs.
   *
   * @param records
   *
   * @returns array of city summary DTOs
   */
  static fromModels(records: CityMaster[]): CitySummaryDTO[] {
    return records.map((record) => CitySummaryDTO.fromModel(record));
  }
}
