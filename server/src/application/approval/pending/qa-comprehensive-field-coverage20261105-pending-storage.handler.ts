
import { Prisma } from '@prisma/client';
import { QaComprehensiveFieldCoverage20261105Status } from '@application/databases/prisma/sqlite-enums';

import {
  ApprovalAction,
  ApprovalEntityType,
  RecordApprovalStatus,
} from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import prisma from '../../databases/prisma/prisma.client';
import type { EntityPendingStorageHandler } from './entity-pending-storage.types';

function isMissingRequiredValue(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}


function isJsonInputValue(value: unknown): value is Prisma.InputJsonValue {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return true;
  if (Array.isArray(value)) return value.every((item) => item === null || isJsonInputValue(item));
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).every((item) => item === null || isJsonInputValue(item));
  }
  return false;
}

function normalizeJsonInput(
  value: unknown,
  fieldName: string
): Prisma.InputJsonValue | typeof Prisma.DbNull | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.DbNull;
  if (!isJsonInputValue(value)) {
    throw new ApprovalError(`${fieldName} must contain valid JSON`);
  }
  return value;
}


type QaComprehensiveFieldCoverage20261105ApprovalPayload = {

  state?: number;

  district?: number;

  city?: number;

  fullName?: string;

  contactMethod?: string;

  fileUpload?: string | null;

  themeColor?: string | null;

  startDate?: string | null;

  appointment?: string | null;

  emailAddress?: string | null;

  internalToken?: string | null;

  billingMonth?: string | null;

  age?: number | null;

  accountPassword?: string | null;

  satisfaction?: number | null;

  searchTerm?: string | null;

  telephone?: string | null;

  preferredTime?: string | null;

  website?: string | null;

  reportingWeek?: string | null;

  interests?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  multiSelect?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  multiImage?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  multiFile?: Prisma.InputJsonValue | typeof Prisma.DbNull;

  tableData?: Prisma.InputJsonValue | typeof Prisma.DbNull;

};

function parseQaComprehensiveFieldCoverage20261105Payload(data: Record<string, unknown>): QaComprehensiveFieldCoverage20261105ApprovalPayload {
  return {

    state: (data.state as number | undefined) ?? (data.state as number | undefined),

    district: (data.district as number | undefined) ?? (data.district as number | undefined),

    city: (data.city as number | undefined) ?? (data.city as number | undefined),

    fullName: (data.full_name as string | undefined) ?? (data.fullName as string | undefined),

    contactMethod: (data.contact_method as string | undefined) ?? (data.contactMethod as string | undefined),

    fileUpload: (data.file_upload as string | undefined) ?? (data.fileUpload as string | undefined),

    themeColor: (data.theme_color as string | undefined) ?? (data.themeColor as string | undefined),

    startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

    appointment: (data.appointment as string | undefined) ?? (data.appointment as string | undefined),

    emailAddress: (data.email_address as string | null | undefined) ?? (data.emailAddress as string | null | undefined) ?? undefined,

    internalToken: (data.internal_token as string | undefined) ?? (data.internalToken as string | undefined),

    billingMonth: (data.billing_month as string | undefined) ?? (data.billingMonth as string | undefined),

    age: (data.age as number | undefined) ?? (data.age as number | undefined),

    accountPassword: (data.account_password as string | undefined) ?? (data.accountPassword as string | undefined),

    satisfaction: (data.satisfaction as number | undefined) ?? (data.satisfaction as number | undefined),

    searchTerm: (data.search_term as string | undefined) ?? (data.searchTerm as string | undefined),

    telephone: (data.telephone as string | undefined) ?? (data.telephone as string | undefined),

    preferredTime: (data.preferred_time as string | undefined) ?? (data.preferredTime as string | undefined),

    website: (data.website as string | undefined) ?? (data.website as string | undefined),

    reportingWeek: (data.reporting_week as string | undefined) ?? (data.reportingWeek as string | undefined),

    interests: normalizeJsonInput(
      data.interests !== undefined ? data.interests : data.interests,
      'interests'
    ),

    multiSelect: normalizeJsonInput(
      data.multi_select !== undefined ? data.multi_select : data.multiSelect,
      'multi_select'
    ),

    multiImage: normalizeJsonInput(
      data.multi_image !== undefined ? data.multi_image : data.multiImage,
      'multi_image'
    ),

    multiFile: normalizeJsonInput(
      data.multi_file !== undefined ? data.multi_file : data.multiFile,
      'multi_file'
    ),

    tableData: normalizeJsonInput(
      data.table !== undefined ? data.table : data.tableData,
      'table'
    ),

  };
}

class QaComprehensiveFieldCoverage20261105PendingStorageHandler implements EntityPendingStorageHandler {
  readonly entityType = ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105;

  async stageCreate(proposedData: Record<string, unknown>): Promise<number> {
    const payload = parseQaComprehensiveFieldCoverage20261105Payload(proposedData);

    if (isMissingRequiredValue(payload.state) || isMissingRequiredValue(payload.district) || isMissingRequiredValue(payload.city) || isMissingRequiredValue(payload.fullName) || isMissingRequiredValue(payload.contactMethod)) {
      throw new ApprovalError('QaComprehensiveFieldCoverage20261105 create payload is missing required fields');
    }

    const created = await prisma.qaComprehensiveFieldCoverage20261105.create({
      data: {

        state: payload.state!,

        district: payload.district!,

        city: payload.city!,

        fullName: payload.fullName!,

        contactMethod: payload.contactMethod!,

        fileUpload: payload.fileUpload!,

        themeColor: payload.themeColor!,

        startDate: payload.startDate!,

        appointment: payload.appointment!,

        emailAddress: payload.emailAddress!,

        internalToken: payload.internalToken!,

        billingMonth: payload.billingMonth!,

        age: payload.age!,

        accountPassword: payload.accountPassword!,

        satisfaction: payload.satisfaction!,

        searchTerm: payload.searchTerm!,

        telephone: payload.telephone!,

        preferredTime: payload.preferredTime!,

        website: payload.website!,

        reportingWeek: payload.reportingWeek!,

        interests: payload.interests!,

        multiSelect: payload.multiSelect!,

        multiImage: payload.multiImage!,

        multiFile: payload.multiFile!,

        tableData: payload.tableData!,

        status: QaComprehensiveFieldCoverage20261105Status.INACTIVE,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      },
    });

    return created.id;
  }

  async linkPendingRequest(entityId: number, requestId: number): Promise<void> {
    await prisma.qaComprehensiveFieldCoverage20261105.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageUpdate(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    _proposedData: Record<string, unknown>,
    requestId: number
  ): Promise<void> {
    await prisma.qaComprehensiveFieldCoverage20261105.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async stageDelete(
    entityId: number,
    _previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void> {
    await prisma.qaComprehensiveFieldCoverage20261105.update({
      where: { id: entityId },
      data: { pendingRequestId: requestId },
    });
  }

  async rollbackPending(
    entityId: number,
    action: ApprovalAction,
    tx?: ApprovalTransactionClient
  ): Promise<void> {
    const client = tx ?? prisma;

    if (action === ApprovalAction.CREATE) {
      await client.qaComprehensiveFieldCoverage20261105.update({
        where: { id: entityId },
        data: {
          ...clearPendingApprovalData(),
          recordApprovalStatus: RecordApprovalStatus.REJECTED,
        },
      });
      return;
    }

    await client.qaComprehensiveFieldCoverage20261105.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }

  async clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void> {
    const client = tx ?? prisma;
    await client.qaComprehensiveFieldCoverage20261105.update({
      where: { id: entityId },
      data: clearPendingApprovalData(),
    });
  }
}

export default new QaComprehensiveFieldCoverage20261105PendingStorageHandler();
