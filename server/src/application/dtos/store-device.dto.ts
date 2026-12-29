
import type { StoreDevice, Prisma } from '@prisma/client';
import type { StoreDeviceStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: StoreDeviceStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * StoreDevice Response DTO
 */
export class StoreDeviceResponseDTO {
  id: number;

  device_type: string;

  device_id: string;

  serial_number: string;

  model_name: string;

  device_status: string;

  store_name: string;

  install_date: string;

  warranty_until: string;

  ownership: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: StoreDevice, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.device_type = record.deviceType;

    this.device_id = record.deviceId;

    this.serial_number = record.serialNumber;

    this.model_name = record.modelName;

    this.device_status = record.deviceStatus;

    this.store_name = record.storeName;

    this.install_date = record.installDate;

    this.warranty_until = record.warrantyUntil;

    this.ownership = record.ownership;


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
    record: StoreDevice,
    pendingApproval?: PendingApprovalRowSource | null
  ): StoreDeviceResponseDTO {
    return new StoreDeviceResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: StoreDevice[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): StoreDeviceResponseDTO[] {
    return records.map((record) =>
      StoreDeviceResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): StoreDeviceResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      deviceType: String(proposed.device_type ?? proposed.deviceType ?? ''),

      deviceId: String(proposed.device_id ?? proposed.deviceId ?? ''),

      serialNumber: String(proposed.serial_number ?? proposed.serialNumber ?? ''),

      modelName: String(proposed.model_name ?? proposed.modelName ?? ''),

      deviceStatus: String(proposed.device_status ?? proposed.deviceStatus ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      installDate: String(proposed.install_date ?? proposed.installDate ?? ''),

      warrantyUntil: String(proposed.warranty_until ?? proposed.warrantyUntil ?? ''),

      ownership: String(proposed.ownership ?? proposed.ownership ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as StoreDevice;

    return StoreDeviceResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: StoreDevice[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): StoreDeviceResponseDTO[] {
    return [
      ...StoreDeviceResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(StoreDeviceResponseDTO.fromPendingCreate),
    ];
  }
}

export class StoreDeviceSummaryDTO {
  id: number;

  model_name: string;

  store_name: string;


  constructor(record: StoreDevice) {
    this.id = record.id;

    this.model_name = record.modelName;

    this.store_name = record.storeName;

  }

  static fromModel(record: StoreDevice): StoreDeviceSummaryDTO {
    return new StoreDeviceSummaryDTO(record);
  }

  static fromModels(records: StoreDevice[]): StoreDeviceSummaryDTO[] {
    return records.map((record) => StoreDeviceSummaryDTO.fromModel(record));
  }
}

