import { randomUUID } from 'crypto';

import { Prisma } from '@prisma/client';

import {
  TransactionActivityAction,
  TransactionTxStatus,
} from '@application/constants';
import { logger } from '@config/logger';
import prisma from '@application/databases/prisma/prisma.client';
import { logActivity } from '@helpers/activity-log.helper';

export type WithTransactionMeta = {
  module: string;
  /** Business context action (e.g. USER_CREATE_WITH_BRANCHES) */
  action: string;
  actorId?: number | null;
  entityType?: string;
  entityId?: number | null;
  data?: Record<string, unknown> | null;
};

function buildLifecycleData(
  transactionId: string,
  txStatus: TransactionTxStatus,
  businessAction: string,
  callerData?: Record<string, unknown> | null,
  rollbackReason?: string
): Record<string, unknown> {
  return {
    ...(callerData ?? {}),
    transactionId,
    txStatus,
    businessAction,
    ...(rollbackReason !== undefined ? { rollbackReason } : {}),
  };
}

async function safeLogActivity(
  input: Parameters<typeof logActivity>[0],
  context: { transactionId: string; phase: string }
): Promise<void> {
  try {
    await logActivity(input);
  } catch (error) {
    logger.error(
      { error, transactionId: context.transactionId, phase: context.phase },
      'Failed to write transaction activity log'
    );
  }
}

/**
 * Run a Prisma interactive transaction and activity-log its lifecycle.
 *
 * Writes TRANSACTION_STARTED, then TRANSACTION_COMMITTED or
 * TRANSACTION_ROLLED_BACK (same transactionId). Activity logging is
 * best-effort and never changes the DB outcome.
 */
export async function withTransaction<T>(
  meta: WithTransactionMeta,
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  const transactionId = randomUUID();
  const base = {
    module: meta.module,
    actorId: meta.actorId,
    entityType: meta.entityType,
    entityId: meta.entityId,
  };

  await safeLogActivity(
    {
      ...base,
      action: TransactionActivityAction.STARTED,
      message: `Transaction started: ${meta.action}`,
      data: buildLifecycleData(
        transactionId,
        TransactionTxStatus.STARTED,
        meta.action,
        meta.data
      ),
    },
    { transactionId, phase: 'started' }
  );

  try {
    const result = await prisma.$transaction(fn);

    await safeLogActivity(
      {
        ...base,
        action: TransactionActivityAction.COMMITTED,
        message: `Transaction committed: ${meta.action}`,
        data: buildLifecycleData(
          transactionId,
          TransactionTxStatus.COMMITTED,
          meta.action,
          meta.data
        ),
      },
      { transactionId, phase: 'committed' }
    );

    return result;
  } catch (error) {
    const rollbackReason =
      error instanceof Error ? error.message : 'Unknown transaction error';

    await safeLogActivity(
      {
        ...base,
        action: TransactionActivityAction.ROLLED_BACK,
        level: 'error',
        message: `Transaction rolled back: ${meta.action} — ${rollbackReason}`,
        data: buildLifecycleData(
          transactionId,
          TransactionTxStatus.ROLLED_BACK,
          meta.action,
          meta.data,
          rollbackReason
        ),
      },
      { transactionId, phase: 'rolled_back' }
    );

    throw error;
  }
}
