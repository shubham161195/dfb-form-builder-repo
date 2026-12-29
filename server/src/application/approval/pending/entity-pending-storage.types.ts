import { ApprovalAction } from '@application/constants';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';

export interface EntityPendingStorageHandler {
  readonly entityType: string;
  stageCreate(proposedData: Record<string, unknown>): Promise<number>;
  linkPendingRequest(entityId: number, requestId: number): Promise<void>;
  stageUpdate(
    entityId: number,
    previousData: Record<string, unknown> | null | undefined,
    proposedData: Record<string, unknown>,
    requestId: number
  ): Promise<void>;
  stageDelete(
    entityId: number,
    previousData: Record<string, unknown> | null | undefined,
    requestId: number
  ): Promise<void>;
  rollbackPending(
    entityId: number,
    action: ApprovalAction,
    tx?: ApprovalTransactionClient
  ): Promise<void>;
  clearPendingFields(entityId: number, tx?: ApprovalTransactionClient): Promise<void>;
}
