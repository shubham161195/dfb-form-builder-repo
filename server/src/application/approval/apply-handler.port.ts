/**
 * Approval apply-handler port (application/infrastructure layer).
 *
 * This port intentionally lives outside `domain/` because it is coupled to the
 * Prisma transaction client — a concrete infrastructure detail. Keeping it here
 * lets the domain layer stay free of any `@prisma/client` dependency while apply
 * handlers retain full type safety on the transaction client.
 */
import { Prisma } from '@prisma/client';
import type { ApprovalApplyContext } from '@application/approval/approval.types';

export type ApprovalTransactionClient = Prisma.TransactionClient;

export interface ApprovalApplyHandler {
  readonly entityType: string;
  applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number>;
  applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number>;
  applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number>;
}
