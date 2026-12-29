/**
 * Activity-log actions and status values for DB transaction lifecycle events.
 */

export const TransactionActivityAction = {
  STARTED: 'TRANSACTION_STARTED',
  COMMITTED: 'TRANSACTION_COMMITTED',
  ROLLED_BACK: 'TRANSACTION_ROLLED_BACK',
} as const;

export type TransactionActivityAction =
  (typeof TransactionActivityAction)[keyof typeof TransactionActivityAction];

export const TransactionTxStatus = {
  STARTED: 'started',
  COMMITTED: 'committed',
  ROLLED_BACK: 'rolled_back',
} as const;

export type TransactionTxStatus =
  (typeof TransactionTxStatus)[keyof typeof TransactionTxStatus];
