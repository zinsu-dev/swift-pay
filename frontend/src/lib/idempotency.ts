/**
 * Idempotency keys for POST /transfers (and any other mutating call).
 * Send as the `Idempotency-Key` header so network retries never double-pay.
 */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}
