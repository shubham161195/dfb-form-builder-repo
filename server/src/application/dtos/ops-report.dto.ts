
import type { OpsReport, Prisma } from '@prisma/client';
import type { OpsReportStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: OpsReportStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * OpsReport Response DTO
 */
export class OpsReportResponseDTO {
  id: number;

  report_name: string;

  store_name: string;

  period: string;

  prepared_by: string;

  summary: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: OpsReport, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.report_name = record.reportName;

    this.store_name = record.storeName;

    this.period = record.period;

    this.prepared_by = record.preparedBy;

    this.summary = record.summary;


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
    record: OpsReport,
    pendingApproval?: PendingApprovalRowSource | null
  ): OpsReportResponseDTO {
    return new OpsReportResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: OpsReport[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): OpsReportResponseDTO[] {
    return records.map((record) =>
      OpsReportResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): OpsReportResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      reportName: String(proposed.report_name ?? proposed.reportName ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      period: String(proposed.period ?? proposed.period ?? ''),

      preparedBy: String(proposed.prepared_by ?? proposed.preparedBy ?? ''),

      summary: String(proposed.summary ?? proposed.summary ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as OpsReport;

    return OpsReportResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: OpsReport[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): OpsReportResponseDTO[] {
    return [
      ...OpsReportResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(OpsReportResponseDTO.fromPendingCreate),
    ];
  }
}

export class OpsReportSummaryDTO {
  id: number;

  report_name: string;

  store_name: string;


  constructor(record: OpsReport) {
    this.id = record.id;

    this.report_name = record.reportName;

    this.store_name = record.storeName;

  }

  static fromModel(record: OpsReport): OpsReportSummaryDTO {
    return new OpsReportSummaryDTO(record);
  }

  static fromModels(records: OpsReport[]): OpsReportSummaryDTO[] {
    return records.map((record) => OpsReportSummaryDTO.fromModel(record));
  }
}

