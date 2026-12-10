import { delay, http, HttpResponse } from 'msw';
import { applyWalletDelta, MOCK_BALANCE_KOBO } from './wallet';
import { recordTransaction } from './transactions';
import { MIN_TRANSFER_KOBO, previewTransferFee, SINGLE_TXN_LIMIT_KOBO } from '@/lib/fees';
import type { Recipient, Transaction, TransferRequest, TransferResult } from '@/types';

/**
 * DEV ONLY — recipient + transfer mocks (VITE_USE_MOCKS=true).
 * Scenario control (tests + manual QA):
 *   - import { setTransfersMockScenario } and call it, or
 *   - set localStorage 'swiftpay-mock-transfers' to a scenario name.
 * localStorage holds only the dev scenario switch — never financial data.
 *
 * Covered: search (found / none / self), success, INSUFFICIENT_FUNDS,
 * ACCOUNT_FROZEN, LIMIT_EXCEEDED, INVALID_PIN, RATE_LIMITED, network
 * failure, 3s slow response, and idempotent replay (same key + same
 * payload returns the stored result without a second debit; same key +
 * different payload returns 409 DUPLICATE_REQUEST with the original).
 */

export type TransfersMockScenario =
  | 'ok'
  | 'pending'
  | 'insufficient'
  | 'frozen'
  | 'limit'
  | 'rate-limited'
  | 'offline'
  | 'slow';

let scenario: TransfersMockScenario = 'ok';

export function setTransfersMockScenario(next: TransfersMockScenario): void {
  scenario = next;
}

function currentScenario(): TransfersMockScenario {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem('swiftpay-mock-transfers');
    if (
      stored === 'ok' ||
      stored === 'pending' ||
      stored === 'insufficient' ||
      stored === 'frozen' ||
      stored === 'limit' ||
      stored === 'rate-limited' ||
      stored === 'offline' ||
      stored === 'slow'
    ) {
      return stored;
    }
  }
  return scenario;
}

interface DirectoryEntry extends Recipient {
  /** Unmasked address — matching only, never returned to the client. */
  email: string;
  frozen?: boolean;
  /** The signed-in demo user. Selecting them is SELF_TRANSFER. */
  isSelf?: boolean;
}

function toRecipient(entry: DirectoryEntry): Recipient {
  return {
    id: entry.id,
    name: entry.name,
    ...(entry.username ? { username: entry.username } : {}),
    maskedEmail: entry.maskedEmail,
    ...(entry.avatarUrl ? { avatarUrl: entry.avatarUrl } : {}),
  };
}

const DIRECTORY: DirectoryEntry[] = [
  { id: 'r-ada', name: 'Adaeze Okafor', username: 'adaeze.o', email: 'adaeze.o@example.com', maskedEmail: 'a***@example.com' },
  { id: 'r-tunde', name: 'Tunde Bakare', username: 'tunde.b', email: 'tunde.b@example.com', maskedEmail: 't***@example.com' },
  { id: 'r-fatima', name: 'Fatima Bello', username: 'fatima.b', email: 'fatima.b@example.com', maskedEmail: 'f***@example.com' },
  { id: 'r-emeka', name: 'Emeka Nwosu', username: 'emeka.n', email: 'emeka.n@example.com', maskedEmail: 'e***@example.com' },
  { id: 'r-aisha', name: 'Aisha Musa', username: 'aisha.m', email: 'aisha.m@example.com', maskedEmail: 'a***@example.com' },
  { id: 'r-chiamaka', name: 'Chiamaka Eze', username: 'chiamaka.e', email: 'chiamaka.e@example.com', maskedEmail: 'c***@example.com' },
  { id: 'r-frozen', name: 'Frozen Account', username: 'frozen', email: 'frozen@example.com', maskedEmail: 'f***@example.com', frozen: true },
  { id: 'u-demo', name: 'Demo User', username: 'demo', email: 'demo@swiftpay.ng', maskedEmail: 'd***@swiftpay.ng', isSelf: true },
];

const CORRECT_PIN = '1234';

interface StoredAttempt {
  status: number;
  body: TransferResult;
  payloadKey: string;
}

/** Completed attempts by Idempotency-Key. Replays return the stored result. */
const idempotencyStore = new Map<string, StoredAttempt>();
let transferSeq = 0;

function payloadKeyOf(body: TransferRequest): string {
  return JSON.stringify([body.recipientId, body.amount, body.narration ?? null, body.pin ?? null]);
}

function asTransferRequest(body: unknown): TransferRequest | null {
  if (typeof body !== 'object' || body === null) return null;
  const candidate = body as { recipientId?: unknown; amount?: unknown; narration?: unknown; pin?: unknown };
  if (typeof candidate.recipientId !== 'string' || candidate.recipientId === '') return null;
  if (typeof candidate.amount !== 'number' || !Number.isInteger(candidate.amount)) return null;
  return {
    recipientId: candidate.recipientId,
    amount: candidate.amount,
    ...(typeof candidate.narration === 'string' && candidate.narration !== '' ? { narration: candidate.narration } : {}),
    ...(typeof candidate.pin === 'string' ? { pin: candidate.pin } : {}),
  };
}

/** E2E hook (dev mocks only): counts transfer POSTs so tests can assert single-submission. */
function countTransferPost(): void {
  try {
    if (typeof window !== 'undefined') {
      const w = window as unknown as { __mswTransferPosts?: number };
      w.__mswTransferPosts = (w.__mswTransferPosts ?? 0) + 1;
    }
  } catch {
    // Non-browser context — counting unavailable, behaviour unaffected.
  }
}

export const transferHandlers = [
  http.get('*/recipients', ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    if (search.length < 3) return HttpResponse.json([]);
    const matches = DIRECTORY.filter(
      (entry) =>
        entry.id.toLowerCase() === search ||
        entry.name.toLowerCase().includes(search) ||
        (entry.username ?? '').toLowerCase().includes(search) ||
        entry.email.toLowerCase().includes(search),
    ).slice(0, 8);
    return HttpResponse.json(matches.map(toRecipient));
  }),

  http.get('*/recipients/:id', ({ params }) => {
    const id = String(params.id);
    const found = DIRECTORY.find((entry) => entry.id === id);
    if (!found) {
      return HttpResponse.json({ code: 'RECIPIENT_NOT_FOUND', message: "We couldn't find that recipient." }, { status: 404 });
    }
    return HttpResponse.json(toRecipient(found));
  }),

  http.post('*/transfers', async ({ request }) => {
    countTransferPost();
    const key = request.headers.get('Idempotency-Key');
    if (!key) {
      return HttpResponse.json({ code: 'MISSING_IDEMPOTENCY_KEY', message: 'An idempotency key is required.' }, { status: 400 });
    }
    const payload = asTransferRequest(await request.json().catch(() => null));
    if (!payload) {
      return HttpResponse.json({ code: 'VALIDATION_ERROR', message: 'Enter a valid recipient and amount.' }, { status: 422 });
    }

    const stored = idempotencyStore.get(key);
    if (stored) {
      if (stored.payloadKey !== payloadKeyOf(payload)) {
        return HttpResponse.json(
          { code: 'DUPLICATE_REQUEST', message: 'This transfer was already submitted.', result: stored.body },
          { status: 409 },
        );
      }
      return HttpResponse.json(stored.body, { status: stored.status, headers: { 'X-Idempotent-Replayed': 'true' } });
    }

    const recipient = DIRECTORY.find((entry) => entry.id === payload.recipientId);
    if (!recipient) {
      return HttpResponse.json({ code: 'RECIPIENT_NOT_FOUND', message: "We couldn't find that recipient." }, { status: 404 });
    }
    if (recipient.isSelf) {
      return HttpResponse.json({ code: 'SELF_TRANSFER', message: "You can't send money to yourself." }, { status: 422 });
    }

    const mode = currentScenario();
    if (mode === 'offline') return HttpResponse.error();
    if (mode === 'rate-limited') {
      return HttpResponse.json({ code: 'RATE_LIMITED', message: 'Too many requests. Wait a minute and try again.' }, { status: 429 });
    }
    if (mode === 'slow') await delay(3000);

    if (typeof payload.pin === 'string' && payload.pin !== CORRECT_PIN) {
      return HttpResponse.json({ code: 'INVALID_PIN', message: 'That PIN is incorrect. Try again.' }, { status: 401 });
    }
    if (recipient.frozen === true || mode === 'frozen') {
      return HttpResponse.json(
        { code: 'ACCOUNT_FROZEN', message: 'This account is frozen. Contact support to resolve it.' },
        { status: 403 },
      );
    }
    if (payload.amount < MIN_TRANSFER_KOBO) {
      return HttpResponse.json({ code: 'VALIDATION_ERROR', message: 'Enter an amount of at least ₦100.00.' }, { status: 422 });
    }
    if (payload.amount > SINGLE_TXN_LIMIT_KOBO || mode === 'limit') {
      return HttpResponse.json(
        { code: 'LIMIT_EXCEEDED', message: 'This amount exceeds the single-transfer limit of ₦200,000.00.' },
        { status: 422 },
      );
    }
    const fee = previewTransferFee(payload.amount);
    if (payload.amount + fee > MOCK_BALANCE_KOBO || mode === 'insufficient') {
      return HttpResponse.json(
        { code: 'INSUFFICIENT_FUNDS', message: 'Insufficient funds for this transfer.' },
        { status: 422 },
      );
    }

    transferSeq += 1;
    const result: Transaction = {
      id: `tx-new-${transferSeq}`,
      reference: `SWP-${91000 + transferSeq}`,
      type: 'transfer',
      direction: 'debit',
      status: mode === 'pending' ? 'pending' : 'success',
      amount: payload.amount,
      fee,
      counterpartyName: recipient.name,
      ...(payload.narration ? { narration: payload.narration } : {}),
      createdAt: new Date().toISOString(),
    };
    // Settle the mock ledger once per idempotency key: replaying the same
    // key returns the stored result above without touching the balance again.
    applyWalletDelta(-(payload.amount + fee));
    recordTransaction(result);
    idempotencyStore.set(key, { status: 201, body: result, payloadKey: payloadKeyOf(payload) });
    return HttpResponse.json(result, { status: 201 });
  }),
];
