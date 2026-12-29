import type { BranchMaster } from '@prisma/client';
import type { BranchStatus } from '@application/databases/prisma/sqlite-enums';
import { toUnixTimestamp } from '@application/helpers/date.helper';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: BranchStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Branch Response DTO
 */
export class BranchResponseDTO {
  id: number;
  branch_name: string;
  branch_code: string;
  address: string | null;
  contact_no: string | null;
  state_id: number | null;
  district_id: number | null;
  city_id: number | null;
  parent_id: number | null;
  pin: string | null;
  lat: number | null;
  long: number | null;
  ro_type_id: number | null;
  ro_ownership_type_id: number | null;
  menu_card_id: number | null;
  account_name: string | null;
  account_number: string | null;
  ifsc: string | null;
  upi_id: string | null;
  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;

  /**
   * Build a branch response from a database record and optional pending approval.
   *
   * @param record
   * @param pendingApproval
   */
  constructor(record: BranchMaster, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;
    this.branch_name = record.branchName;
    this.branch_code = record.branchCode;
    this.address = record.address;
    this.contact_no = record.contactNo;
    this.state_id = record.stateId;
    this.district_id = record.districtId;
    this.city_id = record.cityId;
    this.parent_id = record.parentId;
    this.pin = record.pin ?? null;
    this.lat = toNumberOrNull(record.lat);
    this.long = toNumberOrNull(record.long);
    this.ro_type_id = record.roTypeId ?? null;
    this.ro_ownership_type_id = record.roOwnershipTypeId ?? null;
    this.menu_card_id = record.menuCardId ?? null;
    this.account_name = record.accountName ?? null;
    this.account_number = record.accountNumber ?? null;
    this.ifsc = record.ifsc ?? null;
    this.upi_id = record.upiId ?? null;
    this.status = toApiStatus(record.status);
    this.record_approval_status = resolveRecordApprovalStatus(record.recordApprovalStatus, {
      approvalRequest: pendingApproval,
      isOperationallyActive: record.status === 'ACTIVE',
    });
    this.pending_request_id = record.pendingRequestId;
    this.approval = UserRowApprovalDTO.fromRequest(pendingApproval);
  }

  /**
   * Map a branch model to a response DTO.
   *
   * @param record
   * @param pendingApproval
   *
   * @returns branch response DTO
   */
  static fromModel(
    record: BranchMaster,
    pendingApproval?: PendingApprovalRowSource | null
  ): BranchResponseDTO {
    return new BranchResponseDTO(record, pendingApproval);
  }

  /**
   * Map multiple branch models to response DTOs.
   *
   * @param records
   * @param pendingByEntityId
   *
   * @returns array of branch response DTOs
   */
  static fromModels(
    records: BranchMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): BranchResponseDTO[] {
    return records.map((record) =>
      BranchResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): BranchResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const syntheticBranch = {
      id: request.entityId ?? -request.id,
      branchName: String(proposed.branch_name ?? proposed.branchName ?? ''),
      branchCode: String(proposed.branch_code ?? proposed.branchCode ?? ''),
      address: (proposed.address as string | null) ?? null,
      contactNo: (proposed.contact_no as string | null) ?? (proposed.contactNo as string | null) ?? null,
      stateId: (proposed.state_id as number | null) ?? (proposed.stateId as number | null) ?? null,
      districtId: (proposed.district_id as number | null) ?? (proposed.districtId as number | null) ?? null,
      cityId: (proposed.city_id as number | null) ?? (proposed.cityId as number | null) ?? null,
      parentId: (proposed.parent_id as number | null) ?? (proposed.parentId as number | null) ?? null,
      pin: (proposed.pin as string | null) ?? null,
      lat: (proposed.lat as BranchMaster['lat']) ?? null,
      long: (proposed.long as BranchMaster['long']) ?? null,
      roTypeId:
        (proposed.ro_type_id as number | null) ?? (proposed.roTypeId as number | null) ?? null,
      roOwnershipTypeId:
        (proposed.ro_ownership_type_id as number | null) ??
        (proposed.roOwnershipTypeId as number | null) ??
        null,
      menuCardId:
        (proposed.menu_card_id as number | null) ?? (proposed.menuCardId as number | null) ?? null,
      accountName:
        (proposed.account_name as string | null) ?? (proposed.accountName as string | null) ?? null,
      accountNumber:
        (proposed.account_number as string | null) ??
        (proposed.accountNumber as string | null) ??
        null,
      ifsc: (proposed.ifsc as string | null) ?? null,
      upiId: (proposed.upi_id as string | null) ?? (proposed.upiId as string | null) ?? null,
      status: 'INACTIVE' as BranchStatus,
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as unknown as BranchMaster;

    return BranchResponseDTO.fromModel(syntheticBranch, request);
  }

  static fromModelsWithPendingCreates(
    records: BranchMaster[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): BranchResponseDTO[] {
    return [
      ...BranchResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(BranchResponseDTO.fromPendingCreate),
    ];
  }
}

/**
 * Branch Summary DTO
 */
export class BranchSummaryDTO {
  id: number;
  branch_name: string;
  branch_code: string;

  /**
   * Build a branch summary from a database record.
   *
   * @param record
   */
  constructor(record: BranchMaster) {
    this.id = record.id;
    this.branch_name = record.branchName;
    this.branch_code = record.branchCode;
  }

  /**
   * Map a branch model to a summary DTO.
   *
   * @param record
   *
   * @returns branch summary DTO
   */
  static fromModel(record: BranchMaster): BranchSummaryDTO {
    return new BranchSummaryDTO(record);
  }

  /**
   * Map multiple branch models to summary DTOs.
   *
   * @param records
   *
   * @returns array of branch summary DTOs
   */
  static fromModels(records: BranchMaster[]): BranchSummaryDTO[] {
    return records.map((record) => BranchSummaryDTO.fromModel(record));
  }
}

export type BranchTreeInput = {
  id: number;
  branch_name: string;
  branch_code: string;
  address: string | null;
  contact_no: string | null;
  state_id: number | null;
  district_id: number | null;
  city_id: number | null;
  parent_id: number | null;
  status: string;
  children?: BranchTreeInput[];
};

/**
 * Branch Tree DTO
 */
export class BranchTreeDTO {
  id: number;
  branch_name: string;
  branch_code: string;
  address: string | null;
  contact_no: string | null;
  state_id: number | null;
  district_id: number | null;
  city_id: number | null;
  parent_id: number | null;
  status: string;
  children: BranchTreeDTO[];

  /**
   * Build a branch tree node from hierarchical input.
   *
   * @param node
   */
  constructor(node: BranchTreeInput) {
    this.id = node.id;
    this.branch_name = node.branch_name;
    this.branch_code = node.branch_code;
    this.address = node.address;
    this.contact_no = node.contact_no;
    this.state_id = node.state_id;
    this.district_id = node.district_id;
    this.city_id = node.city_id;
    this.parent_id = node.parent_id;
    this.status = node.status;
    this.children = (node.children ?? []).map((child) => BranchTreeDTO.fromTreeNode(child));
  }

  static fromTreeNode(node: BranchTreeInput): BranchTreeDTO {
    return new BranchTreeDTO(node);
  }

  static fromTreeNodes(nodes: BranchTreeInput[]): BranchTreeDTO[] {
    return nodes.map((node) => BranchTreeDTO.fromTreeNode(node));
  }
}