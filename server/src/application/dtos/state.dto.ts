
import type { StateMaster } from '@prisma/client';
import type { StateStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: StateStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * State Response DTO
 */
export class StateResponseDTO {
  id: number;

  state_name: string;

  state_code: string;

  gst_state_code: string;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  /**
   * Build a state response from a database record and optional pending approval.
   *
   * @param record
   * @param pendingApproval
   */
  constructor(record: StateMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.state_name = record.stateName;

    this.state_code = record.stateCode;

    this.gst_state_code = record.gstStateCode;

    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  /**
   * Map a state model to a response DTO.
   *
   * @param record
   * @param pendingApproval
   *
   * @returns state response DTO
   */
  static fromModel(
    record: StateMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): StateResponseDTO {
    return new StateResponseDTO(record, pendingApproval);
  }

  /**
   * Map multiple state models to response DTOs.
   *
   * @param records
   * @param pendingByEntityId
   *
   * @returns array of state response DTOs
   */
  static fromModels(
    records: StateMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): StateResponseDTO[] {
    return records.map((record) =>
      StateResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): StateResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      stateName: String(proposed.state_name ?? proposed.stateName ?? ''),

      stateCode: String(proposed.state_code ?? proposed.stateCode ?? ''),

      gstStateCode: String(proposed.gst_state_code ?? proposed.gstStateCode ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as StateMaster;

    return StateResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: StateMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): StateResponseDTO[] {
    return [
      ...StateResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(StateResponseDTO.fromPendingCreate),
    ];
  }
}

/**
 * State Summary DTO
 */
export class StateSummaryDTO {
  id: number;
  state_name: string;
  state_code: string;

  /**
   * Build a state summary from a database record.
   *
   * @param record
   */
  constructor(record: StateMaster) {
    this.id = record.id;
    this.state_name = record.stateName;
    this.state_code = record.stateCode;
  }

  /**
   * Map a state model to a summary DTO.
   *
   * @param record
   *
   * @returns state summary DTO
   */
  static fromModel(record: StateMaster): StateSummaryDTO {
    return new StateSummaryDTO(record);
  }

  /**
   * Map multiple state models to summary DTOs.
   *
   * @param records
   *
   * @returns array of state summary DTOs
   */
  static fromModels(records: StateMaster[]): StateSummaryDTO[] {
    return records.map((record) => StateSummaryDTO.fromModel(record));
  }
}
