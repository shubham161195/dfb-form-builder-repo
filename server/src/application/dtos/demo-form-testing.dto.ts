
import type { DemoFormTesting, Prisma } from '@prisma/client';
import type { DemoFormTestingStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: DemoFormTestingStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * DemoFormTesting Response DTO
 */
export class DemoFormTestingResponseDTO {
  id: number;

  name: string;

  multi_select: Prisma.JsonValue | null;

  multi_images: Prisma.JsonValue | null;

  menu_items: Prisma.JsonValue | null;

  state_id: number | null;

  district_id: number | null;

  country_id: string | null;

  external_state_id: string | null;

  city_id: string | null;


  state: {
    id: number;
    state_name?: string;
    state_code?: string;
  } | null;

  district: {
    id: number;
    district_name?: string;
    district_code?: string;
  } | null;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: DemoFormTesting, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.name = record.name;

    this.multi_select = record.multiSelect;

    this.multi_images = record.multiImages;

    this.menu_items = record.menuItems;

    this.state_id = record.stateId;

    this.district_id = record.districtId;

    this.country_id = record.countryId;

    this.external_state_id = record.externalStateId;

    this.city_id = record.cityId;


    const _state = (record as any).state;
    this.state = _state
      ? {
          id: _state.id,
          // ***** Start Form Builder Testing *****
          state_name: _state.stateName ?? _state.name,
          state_code: _state.stateCode,
          // **** End Form Builder Testing ****
        }
      : null;

    const _district = (record as any).district;
    this.district = _district
      ? {
          id: _district.id,
          // ***** Start Form Builder Testing *****
          district_name: _district.districtName ?? _district.name,
          district_code: _district.districtCode,
          // **** End Form Builder Testing ****
        }
      : null;

    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
    this.created_at = formatDate(record.createdAt);
    this.updated_at = formatDate(record.updatedAt);
  }

  static fromModel(
    record: DemoFormTesting,
    pendingApproval?: PendingApprovalRowSource | null
  ): DemoFormTestingResponseDTO {
    return new DemoFormTestingResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: DemoFormTesting[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): DemoFormTestingResponseDTO[] {
    return records.map((record) =>
      DemoFormTestingResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): DemoFormTestingResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      name: String(proposed.name ?? proposed.name ?? ''),

      multiSelect: (proposed.multi_select as Prisma.JsonValue | null) ?? (proposed.multiSelect as Prisma.JsonValue | null) ?? null,

      multiImages: (proposed.multi_images as Prisma.JsonValue | null) ?? (proposed.multiImages as Prisma.JsonValue | null) ?? null,

      menuItems: (proposed.menu_items as Prisma.JsonValue | null) ?? (proposed.menuItems as Prisma.JsonValue | null) ?? null,

      stateId: Number(proposed.state_id ?? proposed.stateId ?? 0),

      districtId: Number(proposed.district_id ?? proposed.districtId ?? 0),

      countryId: proposed.country_id != null ? String(proposed.country_id) : proposed.countryId != null ? String(proposed.countryId) : null,

      externalStateId: proposed.external_state_id != null ? String(proposed.external_state_id) : proposed.externalStateId != null ? String(proposed.externalStateId) : null,

      cityId: proposed.city_id != null ? String(proposed.city_id) : proposed.cityId != null ? String(proposed.cityId) : null,

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as DemoFormTesting;

    return DemoFormTestingResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: DemoFormTesting[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): DemoFormTestingResponseDTO[] {
    return [
      ...DemoFormTestingResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(DemoFormTestingResponseDTO.fromPendingCreate),
    ];
  }
}

export class DemoFormTestingSummaryDTO {
  id: number;

  name: string;


  constructor(record: DemoFormTesting) {
    this.id = record.id;

    this.name = record.name;

  }

  static fromModel(record: DemoFormTesting): DemoFormTestingSummaryDTO {
    return new DemoFormTestingSummaryDTO(record);
  }

  static fromModels(records: DemoFormTesting[]): DemoFormTestingSummaryDTO[] {
    return records.map((record) => DemoFormTestingSummaryDTO.fromModel(record));
  }
}

