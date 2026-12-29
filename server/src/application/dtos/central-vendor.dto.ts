
import type { CentralVendor, Prisma } from '@prisma/client';
import type { CentralVendorStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: CentralVendorStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * CentralVendor Response DTO
 */
export class CentralVendorResponseDTO {
  id: number;

  vendor_name: string;

  vendor_id: string;

  contact_person: string;

  email: string;

  phone: string;

  gst_number: string;

  bank_account: string;

  address: string;

  compliance_document: string;

  contract_reference: string;

  sku_mapping: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: CentralVendor, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.vendor_name = record.vendorName;

    this.vendor_id = record.vendorId;

    this.contact_person = record.contactPerson;

    this.email = record.email;

    this.phone = record.phone;

    this.gst_number = record.gstNumber;

    this.bank_account = record.bankAccount;

    this.address = record.address;

    this.compliance_document = record.complianceDocument;

    this.contract_reference = record.contractReference;

    this.sku_mapping = record.skuMapping;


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
    record: CentralVendor,
    pendingApproval?: PendingApprovalRowSource | null
  ): CentralVendorResponseDTO {
    return new CentralVendorResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: CentralVendor[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): CentralVendorResponseDTO[] {
    return records.map((record) =>
      CentralVendorResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): CentralVendorResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      vendorName: String(proposed.vendor_name ?? proposed.vendorName ?? ''),

      vendorId: String(proposed.vendor_id ?? proposed.vendorId ?? ''),

      contactPerson: String(proposed.contact_person ?? proposed.contactPerson ?? ''),

      email: String(proposed.email ?? proposed.email ?? ''),

      phone: String(proposed.phone ?? proposed.phone ?? ''),

      gstNumber: String(proposed.gst_number ?? proposed.gstNumber ?? ''),

      bankAccount: String(proposed.bank_account ?? proposed.bankAccount ?? ''),

      address: String(proposed.address ?? proposed.address ?? ''),

      complianceDocument: String(proposed.compliance_document ?? proposed.complianceDocument ?? ''),

      contractReference: String(proposed.contract_reference ?? proposed.contractReference ?? ''),

      skuMapping: String(proposed.sku_mapping ?? proposed.skuMapping ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as CentralVendor;

    return CentralVendorResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: CentralVendor[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): CentralVendorResponseDTO[] {
    return [
      ...CentralVendorResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(CentralVendorResponseDTO.fromPendingCreate),
    ];
  }
}

export class CentralVendorSummaryDTO {
  id: number;

  vendor_name: string;


  constructor(record: CentralVendor) {
    this.id = record.id;

    this.vendor_name = record.vendorName;

  }

  static fromModel(record: CentralVendor): CentralVendorSummaryDTO {
    return new CentralVendorSummaryDTO(record);
  }

  static fromModels(records: CentralVendor[]): CentralVendorSummaryDTO[] {
    return records.map((record) => CentralVendorSummaryDTO.fromModel(record));
  }
}

