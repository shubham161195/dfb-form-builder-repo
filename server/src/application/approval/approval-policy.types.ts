import { ApprovalAction, ApprovalMode, ApproverType } from './approval.enums';

export interface ApprovalPolicyRecord {
  id: number;
  entityType: string;
  menuRoute: string;
  action: ApprovalAction;
  requiresApproval: boolean;
  autoApproveIfMakerHasPermission: boolean;
  approvalMode: ApprovalMode;
  levels: number;
  approverType: ApproverType;
  approverRef: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
