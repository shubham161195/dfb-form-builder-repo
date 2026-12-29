
import type { StoreMaster, Prisma } from '@prisma/client';
import type { StoreMasterStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';
import { readStoredFormValues } from '@application/helpers/form-values.helper';

function toApiStatus(status: StoreMasterStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * StoreMaster Response DTO
 */
export class StoreMasterResponseDTO {
  id: number;

  store_type: string;

  store_id: string;

  store_name: string;

  store_owner_name: string;

  bl_code: string;

  email: string;

  phone: string;

  time_zone: string;

  store_format: string;

  opening_time: string;

  closing_time: string;

  gst_number: string;

  fssai_number: string;

  fssai_document: string;

  compliance_documents: Prisma.JsonValue | null;

  pincode: string;

  state: string;

  state_id: string;

  district: string;

  district_id: string;

  city: string;

  city_id: string;

  address: string;

  pricing_group: string;

  loyalty_eligibility: string;

  allowed_devices: Prisma.JsonValue | null;

  central_supplier: string;

  local_inventory_list: string;

  deactivation_document: string;


  store: {
    id: number;
    store_name?: string;
    store_code?: string;
  } | null;

  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: StoreMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.store_type = record.storeType;

    this.store_id = record.storeId;

    this.store_name = record.storeName;

    this.store_owner_name = record.storeOwnerName;

    this.bl_code = record.blCode;

    this.email = record.email;

    this.phone = record.phone;

    this.time_zone = record.timeZone;

    this.store_format = record.storeFormat;

    this.opening_time = record.openingTime;

    this.closing_time = record.closingTime;

    this.gst_number = record.gstNumber;

    this.fssai_number = record.fssaiNumber;

    this.fssai_document = record.fssaiDocument;

    this.compliance_documents = record.complianceDocuments;

    this.pincode = record.pincode;

    this.state = record.state;

    this.state_id = record.state;

    this.district = record.district;

    this.district_id = record.district;

    this.city = record.city;

    this.city_id = record.city;

    const storedFormValues = readStoredFormValues((record as { formValues?: unknown }).formValues);
    for (const [key, value] of Object.entries(storedFormValues)) {
      (this as unknown as Record<string, unknown>)[key] = value;
    }

    this.address = record.address;

    this.pricing_group = record.pricingGroup;

    this.loyalty_eligibility = record.loyaltyEligibility;

    this.allowed_devices = record.allowedDevices;

    this.central_supplier = record.centralSupplier;

    this.local_inventory_list = record.localInventoryList;

    this.deactivation_document = record.deactivationDocument;


    const _store = (record as any).store;
    this.store = _store
      ? {
          id: _store.id,
          // ***** Start Form Builder Testing *****
          store_name: _store.storeName ?? _store.name,
          store_code: _store.storeCode,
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
    record: StoreMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): StoreMasterResponseDTO {
    return new StoreMasterResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: StoreMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): StoreMasterResponseDTO[] {
    return records.map((record) =>
      StoreMasterResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): StoreMasterResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      storeType: String(proposed.store_type ?? proposed.storeType ?? ''),

      storeId: String(proposed.store_id ?? proposed.storeId ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      storeOwnerName: String(proposed.store_owner_name ?? proposed.storeOwnerName ?? ''),

      blCode: String(proposed.bl_code ?? proposed.blCode ?? ''),

      email: String(proposed.email ?? proposed.email ?? ''),

      phone: String(proposed.phone ?? proposed.phone ?? ''),

      timeZone: String(proposed.time_zone ?? proposed.timeZone ?? ''),

      storeFormat: String(proposed.store_format ?? proposed.storeFormat ?? ''),

      openingTime: String(proposed.opening_time ?? proposed.openingTime ?? ''),

      closingTime: String(proposed.closing_time ?? proposed.closingTime ?? ''),

      gstNumber: String(proposed.gst_number ?? proposed.gstNumber ?? ''),

      fssaiNumber: String(proposed.fssai_number ?? proposed.fssaiNumber ?? ''),

      fssaiDocument: String(proposed.fssai_document ?? proposed.fssaiDocument ?? ''),

      complianceDocuments: (proposed.compliance_documents as Prisma.JsonValue | null) ?? (proposed.complianceDocuments as Prisma.JsonValue | null) ?? null,

      pincode: String(proposed.pincode ?? proposed.pincode ?? ''),

      state: String(proposed.state_id ?? proposed.state ?? ''),

      district: String(proposed.district_id ?? proposed.district ?? ''),

      city: String(proposed.city_id ?? proposed.city ?? ''),

      formValues: (proposed.form_values ?? proposed.formValues ?? null) as Prisma.JsonValue | null,

      address: String(proposed.address ?? proposed.address ?? ''),

      pricingGroup: String(proposed.pricing_group ?? proposed.pricingGroup ?? ''),

      loyaltyEligibility: String(proposed.loyalty_eligibility ?? proposed.loyaltyEligibility ?? ''),

      allowedDevices: (proposed.allowed_devices as Prisma.JsonValue | null) ?? (proposed.allowedDevices as Prisma.JsonValue | null) ?? null,

      centralSupplier: String(proposed.central_supplier ?? proposed.centralSupplier ?? ''),

      localInventoryList: String(proposed.local_inventory_list ?? proposed.localInventoryList ?? ''),

      deactivationDocument: String(proposed.deactivation_document ?? proposed.deactivationDocument ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as StoreMaster;

    return StoreMasterResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: StoreMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): StoreMasterResponseDTO[] {
    return [
      ...StoreMasterResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(StoreMasterResponseDTO.fromPendingCreate),
    ];
  }
}

export class StoreMasterSummaryDTO {
  id: number;

  store_name: string;

  store_owner_name: string;


  constructor(record: StoreMaster) {
    this.id = record.id;

    this.store_name = record.storeName;

    this.store_owner_name = record.storeOwnerName;

  }

  static fromModel(record: StoreMaster): StoreMasterSummaryDTO {
    return new StoreMasterSummaryDTO(record);
  }

  static fromModels(records: StoreMaster[]): StoreMasterSummaryDTO[] {
    return records.map((record) => StoreMasterSummaryDTO.fromModel(record));
  }
}

