import {
  ApprovalAction,
  ApprovalRequestStatus,
  ApprovalStepStatus,
  ApproverType,
} from './approval.enums';

export interface ApprovalRequestChangeRecord {
  id: number;
  requestId: number;
  previousData: unknown;
  proposedData: unknown;
  changedFields: unknown;
  storageStrategy: string;
}

export interface ApprovalMakerSummary {
  id: number;
  name: string;
  email: string;
}

export type ApprovalActorSummary = ApprovalMakerSummary;

export interface ApprovalStepRecord {
  id: number;
  requestId: number;
  level: number;
  sequence: number;
  approverType: ApproverType;
  approverRef: string;
  assignedUserId: number | null;
  actedByUserId: number | null;
  status: ApprovalStepStatus;
  dueAt: Date | null;
  actedAt: Date | null;
  comment: string | null;
  actedBy?: ApprovalActorSummary | null;
}

export interface ApprovalRequestRecord {
  id: number;
  requestNo: string;
  entityType: string;
  entityId: number | null;
  action: ApprovalAction;
  status: ApprovalRequestStatus;
  currentLevel: number;
  menuRoute: string;
  makerId: number;
  makerComment: string | null;
  entityVersion: bigint | null;
  appliedAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  changes?: ApprovalRequestChangeRecord | null;
  steps?: ApprovalStepRecord[];
  maker?: ApprovalMakerSummary | null;
}

export type ApprovalRequestWithRelations = ApprovalRequestRecord;
