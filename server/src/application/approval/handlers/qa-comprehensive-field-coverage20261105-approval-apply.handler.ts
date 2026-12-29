
import { Prisma } from '@prisma/client';
import { QaComprehensiveFieldCoverage20261105Status } from '@application/databases/prisma/sqlite-enums';
import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType, RecordApprovalStatus } from '@application/constants';
import { clearPendingApprovalData } from '@application/helpers/record-approval.helper';
import { softDeleteData } from '@repositories/soft-delete.helper';
import { ApprovalError } from '@application/approval/approval.errors';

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

  status?: string;
};

function normalizeStatus(status?: string): QaComprehensiveFieldCoverage20261105Status {
  return status?.toLowerCase() === 'inactive' ? QaComprehensiveFieldCoverage20261105Status.INACTIVE : QaComprehensiveFieldCoverage20261105Status.ACTIVE;
}

/**
 * Applies approved QaComprehensiveFieldCoverage20261105 mutations inside the caller's DB transaction.
 * Always use the provided `tx` client — never the global Prisma client — so create /
 * update / delete commit or roll back atomically with the approval workflow.
 */
class QaComprehensiveFieldCoverage20261105ApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.QA_COMPREHENSIVE_FIELD_COVERAGE20261105;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('QaComprehensiveFieldCoverage20261105 approval apply requires an active DB transaction');
    }
  }

  private parsePayload(data: Record<string, unknown>): QaComprehensiveFieldCoverage20261105ApprovalPayload {
    return {

      state: data.state as number | undefined,

      district: data.district as number | undefined,

      city: data.city as number | undefined,

      fullName: (data.full_name as string | undefined) ?? (data.fullName as string | undefined),

      contactMethod: (data.contact_method as string | undefined) ?? (data.contactMethod as string | undefined),

      fileUpload: (data.file_upload as string | undefined) ?? (data.fileUpload as string | undefined),

      themeColor: (data.theme_color as string | undefined) ?? (data.themeColor as string | undefined),

      startDate: (data.start_date as string | undefined) ?? (data.startDate as string | undefined),

      appointment: data.appointment as string | undefined,

      emailAddress: (data.email_address as string | null | undefined) ?? (data.emailAddress as string | null | undefined) ?? undefined,

      internalToken: (data.internal_token as string | undefined) ?? (data.internalToken as string | undefined),

      billingMonth: (data.billing_month as string | undefined) ?? (data.billingMonth as string | undefined),

      age: data.age as number | undefined,

      accountPassword: (data.account_password as string | undefined) ?? (data.accountPassword as string | undefined),

      satisfaction: data.satisfaction as number | undefined,

      searchTerm: (data.search_term as string | undefined) ?? (data.searchTerm as string | undefined),

      telephone: data.telephone as string | undefined,

      preferredTime: (data.preferred_time as string | undefined) ?? (data.preferredTime as string | undefined),

      website: data.website as string | undefined,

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

      status: data.status as string | undefined,
    };
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = this.parsePayload(ctx.proposedData);

    if (isMissingRequiredValue(payload.state) || isMissingRequiredValue(payload.district) || isMissingRequiredValue(payload.city) || isMissingRequiredValue(payload.fullName) || isMissingRequiredValue(payload.contactMethod)) {
      throw new ApprovalError('QaComprehensiveFieldCoverage20261105 create payload is missing required fields');
    }


    if (ctx.entityId) {
      await tx.qaComprehensiveFieldCoverage20261105.update({
        where: { id: ctx.entityId },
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

          // ***** Start Form Builder Testing_5_11 *****
          emailAddress: payload.emailAddress?.toLowerCase() ?? null,
          // **** End Form Builder Testing_5_11 ****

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

          status: normalizeStatus(payload.status),
          recordApprovalStatus: RecordApprovalStatus.APPROVED,
          updatedBy: ctx.actorId,
          ...clearPendingApprovalData(),
        },
      });
      return ctx.entityId;
    }

    const record = await tx.qaComprehensiveFieldCoverage20261105.create({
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

        // ***** Start Form Builder Testing_5_11 *****
        emailAddress: payload.emailAddress?.toLowerCase() ?? null,
        // **** End Form Builder Testing_5_11 ****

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

        status: normalizeStatus(payload.status),
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        createdBy: ctx.actorId,
        updatedBy: ctx.actorId,
      },
    });

    return record.id;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('QaComprehensiveFieldCoverage20261105 update approval requires entityId');
    }

    const payload = this.parsePayload(ctx.proposedData);
    const updateData: Prisma.QaComprehensiveFieldCoverage20261105UncheckedUpdateInput = {
      ...clearPendingApprovalData(),
      recordApprovalStatus: RecordApprovalStatus.APPROVED,
      updatedBy: ctx.actorId,
    };


    if (payload.state !== undefined) {
      updateData.state = payload.state;
    }

    if (payload.district !== undefined) {
      updateData.district = payload.district;
    }

    if (payload.city !== undefined) {
      updateData.city = payload.city;
    }

    if (payload.fullName !== undefined) {
      updateData.fullName = payload.fullName;
    }

    if (payload.contactMethod !== undefined) {
      updateData.contactMethod = payload.contactMethod;
    }

    if (payload.fileUpload !== undefined) {
      updateData.fileUpload = payload.fileUpload;
    }

    if (payload.themeColor !== undefined) {
      updateData.themeColor = payload.themeColor;
    }

    if (payload.startDate !== undefined) {
      updateData.startDate = payload.startDate;
    }

    if (payload.appointment !== undefined) {
      updateData.appointment = payload.appointment;
    }

    if (payload.emailAddress !== undefined) {
      // ***** Start Form Builder Testing_5_11 *****
      updateData.emailAddress = payload.emailAddress?.toLowerCase() ?? null;
      // **** End Form Builder Testing_5_11 ****
    }

    if (payload.internalToken !== undefined) {
      updateData.internalToken = payload.internalToken;
    }

    if (payload.billingMonth !== undefined) {
      updateData.billingMonth = payload.billingMonth;
    }

    if (payload.age !== undefined) {
      updateData.age = payload.age;
    }

    if (payload.accountPassword !== undefined) {
      updateData.accountPassword = payload.accountPassword;
    }

    if (payload.satisfaction !== undefined) {
      updateData.satisfaction = payload.satisfaction;
    }

    if (payload.searchTerm !== undefined) {
      updateData.searchTerm = payload.searchTerm;
    }

    if (payload.telephone !== undefined) {
      updateData.telephone = payload.telephone;
    }

    if (payload.preferredTime !== undefined) {
      updateData.preferredTime = payload.preferredTime;
    }

    if (payload.website !== undefined) {
      updateData.website = payload.website;
    }

    if (payload.reportingWeek !== undefined) {
      updateData.reportingWeek = payload.reportingWeek;
    }

    if (payload.interests !== undefined) {
      updateData.interests = payload.interests;
    }

    if (payload.multiSelect !== undefined) {
      updateData.multiSelect = payload.multiSelect;
    }

    if (payload.multiImage !== undefined) {
      updateData.multiImage = payload.multiImage;
    }

    if (payload.multiFile !== undefined) {
      updateData.multiFile = payload.multiFile;
    }

    if (payload.tableData !== undefined) {
      updateData.tableData = payload.tableData;
    }

    if (payload.status !== undefined) {
      updateData.status = normalizeStatus(payload.status);
    }

    await tx.qaComprehensiveFieldCoverage20261105.update({
      where: { id: entityId },
      data: updateData,
    });

    return entityId;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const entityId = ctx.entityId;
    if (!entityId) {
      throw new ApprovalError('QaComprehensiveFieldCoverage20261105 delete approval requires entityId');
    }

    await tx.qaComprehensiveFieldCoverage20261105.update({
      where: { id: entityId },
      data: {
        ...softDeleteData(),
        ...clearPendingApprovalData(),
        updatedBy: ctx.actorId,
      },
    });

    return entityId;
  }
}

export default new QaComprehensiveFieldCoverage20261105ApprovalApplyHandler();
