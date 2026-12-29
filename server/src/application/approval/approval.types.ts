import { ApprovalAction, ApprovalRequestStatus } from './approval.enums';

export interface ApprovalActor {
  userId: number;
  email: string;
  role?: string;
}

export interface SubmitApprovalInput {
  entityType: string;
  action: ApprovalAction;
  menuRoute: string;
  actor: ApprovalActor;
  proposedData: Record<string, unknown>;
  previousData?: Record<string, unknown> | null;
  entityId?: number;
  entityVersion?: bigint;
  makerComment?: string;
}

export interface SubmitApprovalResult {
  status: ApprovalRequestStatus | 'APPLIED';
  approvalRequestId?: number;
  requestNo?: string;
  entityId?: number;
  autoApproved: boolean;
}

export type ApprovalMutationResult<TApplied> =
  | {
      kind: 'applied';
      data: TApplied;
      approvalRequestId?: number;
      requestNo?: string;
    }
  | {
      kind: 'pending';
      approvalRequestId: number;
      requestNo: string;
      entityId?: number;
    };

export interface ApprovalApplyContext {
  requestId: number;
  entityId?: number | null;
  proposedData: Record<string, unknown>;
  previousData?: Record<string, unknown> | null;
  makerId: number;
  actorId: number;
}

export interface UserApprovalPayload {
  name?: string;
  email?: string;
  password?: string;
  mobile?: string | null;
  mobile_no2?: string | null;
  remarks?: string | null;
  photo_id?: number | null;
  role_id?: number;
  shift_id?: number | null;
  branch_ids?: number[];
  status?: string;
}
