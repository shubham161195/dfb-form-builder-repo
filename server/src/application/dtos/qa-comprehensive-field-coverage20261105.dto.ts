
import type { QaComprehensiveFieldCoverage20261105, Prisma } from '@prisma/client';
import type { QaComprehensiveFieldCoverage20261105Status } from '@application/databases/prisma/sqlite-enums';
import { UserRowApprovalDTO, PendingApprovalRowSource } from '@application/dtos/approval.dto';
import { formatDate, toUnixTimestamp } from '@application/helpers/date.helper';
import { resolveRecordApprovalStatus } from '@application/helpers/record-approval.helper';

function toApiStatus(status: QaComprehensiveFieldCoverage20261105Status): 'active' | 'inactive' {
  return status === 'INACTIVE' ? 'inactive' : 'active';
}

/**
 * QaComprehensiveFieldCoverage20261105 Response DTO
 */
export class QaComprehensiveFieldCoverage20261105ResponseDTO {
  id: number;

  state: number;

  district: number;

  city: number;

  full_name: string;

  contact_method: string;

  file_upload: string | null;

  theme_color: string | null;

  start_date: string | null;

  appointment: string | null;

  email_address: string | null;

  internal_token: string | null;

  billing_month: string | null;

  age: number | null;

  account_password: string | null;

  satisfaction: number | null;

  search_term: string | null;

  telephone: string | null;

  preferred_time: string | null;

  website: string | null;

  reporting_week: string | null;

  interests: Prisma.JsonValue | null;

  multi_select: Prisma.JsonValue | null;

  multi_image: Prisma.JsonValue | null;

  multi_file: Prisma.JsonValue | null;

  table: Prisma.JsonValue | null;


  status: 'active' | 'inactive';
  record_approval_status: string;
  pending_request_id: number | null;
  approval: UserRowApprovalDTO;
  created_at: string;
  updated_at: string;

  constructor(record: QaComprehensiveFieldCoverage20261105, pendingApproval?: PendingApprovalRowSource | null) {
    this.id = record.id;

    this.state = record.state;

    this.district = record.district;

    this.city = record.city;

    this.full_name = record.fullName;

    this.contact_method = record.contactMethod;

    this.file_upload = record.fileUpload;

    this.theme_color = record.themeColor;

    this.start_date = record.startDate;

    this.appointment = record.appointment;

    this.email_address = record.emailAddress;

    this.internal_token = record.internalToken;

    this.billing_month = record.billingMonth;

    this.age = record.age;

    this.account_password = record.accountPassword;

    this.satisfaction = record.satisfaction;

    this.search_term = record.searchTerm;

    this.telephone = record.telephone;

    this.preferred_time = record.preferredTime;

    this.website = record.website;

    this.reporting_week = record.reportingWeek;

    this.interests = record.interests;

    this.multi_select = record.multiSelect;

    this.multi_image = record.multiImage;

    this.multi_file = record.multiFile;

    this.table = record.tableData;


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
    record: QaComprehensiveFieldCoverage20261105,
    pendingApproval?: PendingApprovalRowSource | null
  ): QaComprehensiveFieldCoverage20261105ResponseDTO {
    return new QaComprehensiveFieldCoverage20261105ResponseDTO(record, pendingApproval);
  }

  static fromModels(
    records: QaComprehensiveFieldCoverage20261105[],
    pendingByEntityId: Map<number, PendingApprovalRowSource> = new Map()
  ): QaComprehensiveFieldCoverage20261105ResponseDTO[] {
    return records.map((record) =>
      QaComprehensiveFieldCoverage20261105ResponseDTO.fromModel(record, pendingByEntityId.get(record.id))
    );
  }

  static fromPendingCreate(request: PendingApprovalRowSource): QaComprehensiveFieldCoverage20261105ResponseDTO {
    const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
    const statusRaw = String(proposed.status ?? 'inactive').toLowerCase();
    const syntheticRecord = {
      id: request.entityId ?? -request.id,

      state: Number(proposed.state ?? proposed.state ?? 0),

      district: Number(proposed.district ?? proposed.district ?? 0),

      city: Number(proposed.city ?? proposed.city ?? 0),

      fullName: String(proposed.full_name ?? proposed.fullName ?? ''),

      contactMethod: String(proposed.contact_method ?? proposed.contactMethod ?? ''),

      fileUpload: (proposed.file_upload as string | null) ?? (proposed.fileUpload as string | null) ?? null,

      themeColor: (proposed.theme_color as string | null) ?? (proposed.themeColor as string | null) ?? null,

      startDate: (proposed.start_date as string | null) ?? (proposed.startDate as string | null) ?? null,

      appointment: (proposed.appointment as string | null) ?? (proposed.appointment as string | null) ?? null,

      emailAddress: (proposed.email_address as string | null) ?? (proposed.emailAddress as string | null) ?? null,

      internalToken: (proposed.internal_token as string | null) ?? (proposed.internalToken as string | null) ?? null,

      billingMonth: (proposed.billing_month as string | null) ?? (proposed.billingMonth as string | null) ?? null,

      age: Number(proposed.age ?? proposed.age ?? 0),

      accountPassword: (proposed.account_password as string | null) ?? (proposed.accountPassword as string | null) ?? null,

      satisfaction: Number(proposed.satisfaction ?? proposed.satisfaction ?? 0),

      searchTerm: (proposed.search_term as string | null) ?? (proposed.searchTerm as string | null) ?? null,

      telephone: (proposed.telephone as string | null) ?? (proposed.telephone as string | null) ?? null,

      preferredTime: (proposed.preferred_time as string | null) ?? (proposed.preferredTime as string | null) ?? null,

      website: (proposed.website as string | null) ?? (proposed.website as string | null) ?? null,

      reportingWeek: (proposed.reporting_week as string | null) ?? (proposed.reportingWeek as string | null) ?? null,

      interests: (proposed.interests as Prisma.JsonValue | null) ?? (proposed.interests as Prisma.JsonValue | null) ?? null,

      multiSelect: (proposed.multi_select as Prisma.JsonValue | null) ?? (proposed.multiSelect as Prisma.JsonValue | null) ?? null,

      multiImage: (proposed.multi_image as Prisma.JsonValue | null) ?? (proposed.multiImage as Prisma.JsonValue | null) ?? null,

      multiFile: (proposed.multi_file as Prisma.JsonValue | null) ?? (proposed.multiFile as Prisma.JsonValue | null) ?? null,

      tableData: (proposed.table as Prisma.JsonValue | null) ?? (proposed.tableData as Prisma.JsonValue | null) ?? null,

      status: statusRaw === 'inactive' ? 'INACTIVE' : 'ACTIVE',
      recordApprovalStatus: 'PENDING',
      pendingRequestId: request.id,
      deletedAt: null,
      createdBy: null,
      updatedBy: null,
      createdAt: toUnixTimestamp(request.createdAt),
      updatedAt: toUnixTimestamp(request.createdAt),
    } as QaComprehensiveFieldCoverage20261105;

    return QaComprehensiveFieldCoverage20261105ResponseDTO.fromModel(syntheticRecord, request);
  }

  static fromModelsWithPendingCreates(
    records: QaComprehensiveFieldCoverage20261105[],
    pendingByEntityId: Map<number, PendingApprovalRowSource>,
    pendingCreates: PendingApprovalRowSource[]
  ): QaComprehensiveFieldCoverage20261105ResponseDTO[] {
    return [
      ...QaComprehensiveFieldCoverage20261105ResponseDTO.fromModels(records, pendingByEntityId),
      ...pendingCreates.map(QaComprehensiveFieldCoverage20261105ResponseDTO.fromPendingCreate),
    ];
  }
}

export class QaComprehensiveFieldCoverage20261105SummaryDTO {
  id: number;

  full_name: string;


  constructor(record: QaComprehensiveFieldCoverage20261105) {
    this.id = record.id;

    this.full_name = record.fullName;

  }

  static fromModel(record: QaComprehensiveFieldCoverage20261105): QaComprehensiveFieldCoverage20261105SummaryDTO {
    return new QaComprehensiveFieldCoverage20261105SummaryDTO(record);
  }

  static fromModels(records: QaComprehensiveFieldCoverage20261105[]): QaComprehensiveFieldCoverage20261105SummaryDTO[] {
    return records.map((record) => QaComprehensiveFieldCoverage20261105SummaryDTO.fromModel(record));
  }
}

