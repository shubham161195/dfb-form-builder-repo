
import type { SalesInsight, Prisma } from '@prisma/client';
import type { SalesInsightStatus } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: SalesInsightStatus): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * SalesInsight Response DTO
 */
export class SalesInsightResponseDTO {
  id: number;

  report_name: string;

  store_name: string;

  product_name: string;

  period: string;

  sales_amount: number;

  mailer_note: string;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: SalesInsight, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.report_name = record.reportName;

    this.store_name = record.storeName;

    this.product_name = record.productName;

    this.period = record.period;

    this.sales_amount = record.salesAmount;

    this.mailer_note = record.mailerNote;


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
    record: SalesInsight,
    pendingApproval?: PendingApprovalRowSource | null
  ): SalesInsightResponseDTO {
    return new SalesInsightResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: SalesInsight[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): SalesInsightResponseDTO[] {
    return records.map((record) =>
      SalesInsightResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): SalesInsightResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      reportName: String(proposed.report_name ?? proposed.reportName ?? ''),

      storeName: String(proposed.store_name ?? proposed.storeName ?? ''),

      productName: String(proposed.product_name ?? proposed.productName ?? ''),

      period: String(proposed.period ?? proposed.period ?? ''),

      salesAmount: Number(proposed.sales_amount ?? proposed.salesAmount ?? 0),

      mailerNote: String(proposed.mailer_note ?? proposed.mailerNote ?? ''),

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as SalesInsight;

    return SalesInsightResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: SalesInsight[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): SalesInsightResponseDTO[] {
    return [
      ...SalesInsightResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(SalesInsightResponseDTO.fromPendingCreate),
    ];
  }
}

export class SalesInsightSummaryDTO {
  id: number;

  report_name: string;

  store_name: string;


  constructor(record: SalesInsight) {
    this.id = record.id;

    this.report_name = record.reportName;

    this.store_name = record.storeName;

  }

  static fromModel(record: SalesInsight): SalesInsightSummaryDTO {
    return new SalesInsightSummaryDTO(record);
  }

  static fromModels(records: SalesInsight[]): SalesInsightSummaryDTO[] {
    return records.map((record) => SalesInsightSummaryDTO.fromModel(record));
  }
}

