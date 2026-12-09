import axios from 'axios';
import { http, toApiError } from './http';
import type { ApiError } from '@/types';
import type { Recipient, TransferRequest, TransferResult } from '@/types';

function isTransferResult(value: unknown): value is TransferResult {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { id?: unknown; reference?: unknown; status?: unknown };
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.reference === 'string' &&
    (candidate.status === 'success' || candidate.status === 'pending')
  );
}

/** GET /recipients — search by email or username. */
export async function lookupRecipient(query: string): Promise<Recipient[]> {
  const res = await http.get<Recipient[]>('/recipients', { params: { search: query } });
  return res.data;
}

/** GET /recipients/:id — single recipient (used for /send?to= prefill). */
export async function getRecipient(id: string): Promise<Recipient> {
  const res = await http.get<Recipient>(`/recipients/${encodeURIComponent(id)}`);
  return res.data;
}

/**
 * POST /transfers — idempotent send. The key travels in the
 * Idempotency-Key header via the Section 3 client.
 *
 * A 409 DUPLICATE_REQUEST that carries the original result is treated as
 * success: the money already moved, so we load the original receipt.
 */
export async function createTransfer(payload: TransferRequest, idempotencyKey: string): Promise<TransferResult> {
  try {
    const res = await http.post<TransferResult>('/transfers', payload, { idempotencyKey });
    return res.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      const original = (error.response.data as { result?: unknown } | undefined)?.result;
      if (isTransferResult(original)) return original;
    }
    throw toApiError(error);
  }
}
