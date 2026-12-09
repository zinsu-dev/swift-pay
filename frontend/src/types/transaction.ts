export type TransactionType = 'fund' | 'transfer' | 'withdrawal';

export type TransactionDirection = 'credit' | 'debit';

export type TransactionStatus = 'pending' | 'success' | 'failed';

export interface Transaction {
  id: string;
  reference: string;
  type: TransactionType;
  direction: TransactionDirection;
  status: TransactionStatus;
  /** Integer kobo. Display only via formatNaira. */
  amount: number;
  /** Integer kobo. */
  fee: number;
  counterpartyName?: string;
  narration?: string;
  /** Present when status is "failed". Shown on the receipt. */
  failureReason?: string;
  /** ISO 8601 string. */
  createdAt: string;
}

export type SpendingRange = '7d' | '30d';

/** One bucket of spending. Credit and debit are integer kobo. */
export interface SpendingPoint {
  /** ISO date string (yyyy-mm-dd). */
  date: string;
  credit: number;
  debit: number;
}
