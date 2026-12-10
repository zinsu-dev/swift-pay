import { http, HttpResponse } from 'msw';
import { applyWalletDelta } from './wallet';
import { recordTransaction } from './transactions';
import { MAX_FUND_KOBO, MIN_FUND_KOBO, previewFundingFee } from '@/lib/fees';
import type { Transaction } from '@/types';

/**
 * DEV ONLY — funding mocks (VITE_USE_MOCKS=true).
 * Scenario control (manual QA):
 *   - import { setFundingMockScenario } and call it, or
 *   - set localStorage 'swiftpay-mock-funding' to a scenario name.
 * localStorage holds only the dev scenario switch — never financial data.
 *
 * Covered: init validation error (below minimum), success after 2 polls,
 * payment failed (with reason), abandoned (pending forever), slow webhook
 * (success after ~8 polls / 20s), reference not found (404), server error,
 * and network failure. Replays on the same Idempotency-Key return the
 * stored init result without creating a second record.
 */

export type FundingMockScenario =
  | 'ok'
  | 'failed'
  | 'abandoned'
  | 'slow'
  | 'server-error'
  | 'offline';

let scenario: FundingMockScenario = 'ok';

export function setFundingMockScenario(next: FundingMockScenario): void {
  scenario = next;
}

function currentScenario(): FundingMockScenario {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem('swiftpay-mock-funding');
    if (
      stored === 'ok' ||
      stored === 'failed' ||
      stored === 'abandoned' ||
      stored === 'slow' ||
      stored === 'server-error' ||
      stored === 'offline'
    ) {
      return stored;
    }
  }
  return scenario;
}

type FundingOutcome = 'success' | 'failed' | 'abandoned' | 'slow';

const FUNDING_STORE_KEY = 'swiftpay-mock-funding-records';

/**
 * Persist funding records across full-page reloads (e.g. the Paystack
 * redirect back to /fund/callback). Without this the in-memory map is
 * wiped by the redirect and every callback would 404. Dev-only mock
 * state — never real user data.
 */
function persistFundingRecords(records: Map<string, FundingRecord>): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(FUNDING_STORE_KEY, JSON.stringify([...records.values()]));
    }
  } catch {
    // Storage unavailable — records live only for the current page.
  }
}

function restoreFundingRecords(into: Map<string, FundingRecord>): void {
  try {
    if (typeof window === 'undefined') return;
    const raw = window.sessionStorage.getItem(FUNDING_STORE_KEY);
    if (!raw) return;
    const list = JSON.parse(raw) as FundingRecord[];
    if (!Array.isArray(list)) return;
    for (const record of list) {
      if (record && typeof record.reference === 'string' && !into.has(record.reference)) {
        into.set(record.reference, { ...record, settled: record.settled === true });
      }
    }
  } catch {
    // Corrupt or unavailable storage — start from an empty ledger.
  }
}

interface FundingRecord {
  reference: string;
  amount: number;
  fee: number;
  outcome: FundingOutcome;
  polls: number;
  createdAt: string;
  /** Set once the success has been applied to the mock ledger (no double-credit). */
  settled: boolean;
}

const fundingRecords = new Map<string, FundingRecord>();
let fundingSeq = 0;

interface StoredInit {
  status: number;
  body: { authorizationUrl: string; reference: string };
  payloadKey: string;
}

/** Init attempts by Idempotency-Key. Replays return the stored result. */
const fundingIdempotency = new Map<string, StoredInit>();

function asInitBody(body: unknown): { amount: number } | null {
  if (typeof body !== 'object' || body === null) return null;
  const amount = (body as { amount?: unknown }).amount;
  if (typeof amount !== 'number' || !Number.isInteger(amount)) return null;
  return { amount };
}

function toTransaction(record: FundingRecord, status: Transaction['status'], failureReason?: string): Transaction {
  return {
    id: `fund-${record.reference}`,
    reference: record.reference,
    type: 'fund',
    direction: 'credit',
    status,
    amount: record.amount,
    fee: record.fee,
    counterpartyName: 'Paystack',
    narration: 'Wallet funding',
    ...(failureReason ? { failureReason } : {}),
    createdAt: record.createdAt,
  };
}

/**
 * Resolve a funding reference for the shared transaction-detail route.
 * Returns null when the reference is not a funding record (normal 404
 * path applies), otherwise the polled transaction or a mock error.
 */
restoreFundingRecords(fundingRecords);

export function getFundingDetail(
  reference: string,
): { transaction: Transaction } | { error: 'not-found' | 'server-error' } | null {
  const record = fundingRecords.get(reference);
  if (!record) return null;
  if (currentScenario() === 'offline') return { error: 'server-error' };
  if (currentScenario() === 'server-error') return { error: 'server-error' };
  record.polls += 1;
  persistFundingRecords(fundingRecords);
  if (record.outcome === 'abandoned') return { transaction: toTransaction(record, 'pending') };
  if (record.outcome === 'failed') {
    if (record.polls < 2) return { transaction: toTransaction(record, 'pending') };
    return {
      transaction: toTransaction(record, 'failed', 'The card payment was declined by your bank. You were not charged.'),
    };
  }
  const threshold = record.outcome === 'slow' ? 8 : 2;
  if (record.polls < threshold) return { transaction: toTransaction(record, 'pending') };
  if (!record.settled) {
    // Credit the mock ledger exactly once, no matter how often the
    // client polls the finished reference.
    record.settled = true;
    applyWalletDelta(record.amount);
    recordTransaction(toTransaction(record, 'success'));
  }
  return { transaction: toTransaction(record, 'success') };
}

export const fundingHandlers = [
  http.post('*/wallet/fund', async ({ request }) => {
    if (currentScenario() === 'offline') return HttpResponse.error();
    if (currentScenario() === 'server-error') {
      return HttpResponse.json({ code: 'FUND_UNAVAILABLE', message: 'Funding is unavailable right now. Try again.' }, { status: 500 });
    }

    const key = request.headers.get('Idempotency-Key');
    if (!key) {
      return HttpResponse.json({ code: 'MISSING_IDEMPOTENCY_KEY', message: 'An idempotency key is required.' }, { status: 400 });
    }
    const body = asInitBody(await request.json().catch(() => null));
    if (!body || body.amount < MIN_FUND_KOBO || body.amount > MAX_FUND_KOBO) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Enter an amount between ₦1,000.00 and ₦5,000,000.00.',
          fieldErrors: { amount: 'Enter an amount between ₦1,000.00 and ₦5,000,000.00.' },
        },
        { status: 422 },
      );
    }

    const payloadKey = JSON.stringify([body.amount]);
    const stored = fundingIdempotency.get(key);
    if (stored) {
      if (stored.payloadKey !== payloadKey) {
        return HttpResponse.json(
          { code: 'DUPLICATE_REQUEST', message: 'This funding attempt was already submitted.', result: stored.body },
          { status: 409 },
        );
      }
      return HttpResponse.json(stored.body, { status: stored.status, headers: { 'X-Idempotent-Replayed': 'true' } });
    }

    const mode = currentScenario();
    const outcome: FundingOutcome =
      mode === 'failed' ? 'failed' : mode === 'abandoned' ? 'abandoned' : mode === 'slow' ? 'slow' : 'success';

    fundingSeq += 1;
    const reference = `FND-${91000 + fundingSeq}`;
    fundingRecords.set(reference, {
      reference,
      amount: body.amount,
      fee: previewFundingFee(body.amount),
      outcome,
      polls: 0,
      settled: false,
      createdAt: new Date().toISOString(),
    });

    const responseBody = {
      authorizationUrl: `https://checkout.paystack.com/pay/mock-${reference.toLowerCase()}`,
      reference,
    };
    fundingIdempotency.set(key, { status: 201, body: responseBody, payloadKey });
    persistFundingRecords(fundingRecords);
    return HttpResponse.json(responseBody, { status: 201 });
  }),
];
