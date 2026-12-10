import axios from 'axios';
import { http, toApiError } from './http';
import { getTransaction } from './transactions';
import type { FundInitRequest, FundInitResponse, Transaction } from '@/types';

/**
 * POST /wallet/fund — initialize a Paystack funding attempt.
 * The key travels in the Idempotency-Key header via the Section 3 client.
 */
export async function initializeFunding(payload: FundInitRequest, idempotencyKey: string): Promise<FundInitResponse> {
  try {
    const res = await http.post<FundInitResponse>('/wallet/fund', payload, { idempotencyKey });
    return res.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      const data = error.response.data as { authorizationUrl?: unknown; reference?: unknown } | undefined;
      if (typeof data?.authorizationUrl === 'string' && typeof data?.reference === 'string') {
        return { authorizationUrl: data.authorizationUrl, reference: data.reference };
      }
    }
    throw toApiError(error);
  }
}

/** GET /wallet/transactions/:reference — backend-reported funding status. Never trust the redirect alone. */
export async function getFundingStatus(reference: string): Promise<Transaction> {
  return getTransaction(reference);
}
