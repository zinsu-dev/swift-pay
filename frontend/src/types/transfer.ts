import type { Transaction } from './transaction';

/** A verified recipient that can receive transfers. PII is minimal by design. */
export interface Recipient {
  id: string;
  name: string;
  username?: string;
  /** Masked for display, e.g. "a***@example.com". */
  maskedEmail: string;
  avatarUrl?: string;
}

export interface TransferRequest {
  recipientId: string;
  /** Integer kobo. */
  amount: number;
  narration?: string;
  /** Transaction PIN. Only sent when VITE_REQUIRE_PIN=true. Never stored. */
  pin?: string;
}

/**
 * Transfer result — a regular Transaction whose status may still be
 * "pending" (settling) or "success".
 */
export type TransferResult = Transaction;

export type TransferErrorCode =
  | 'INSUFFICIENT_FUNDS'
  | 'ACCOUNT_FROZEN'
  | 'RECIPIENT_NOT_FOUND'
  | 'SELF_TRANSFER'
  | 'LIMIT_EXCEEDED'
  | 'INVALID_PIN'
  | 'DUPLICATE_REQUEST'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR';

export const TRANSFER_ERROR_CODES: readonly TransferErrorCode[] = [
  'INSUFFICIENT_FUNDS',
  'ACCOUNT_FROZEN',
  'RECIPIENT_NOT_FOUND',
  'SELF_TRANSFER',
  'LIMIT_EXCEEDED',
  'INVALID_PIN',
  'DUPLICATE_REQUEST',
  'RATE_LIMITED',
  'NETWORK_ERROR',
] as const;
