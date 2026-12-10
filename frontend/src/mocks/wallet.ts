import { http, HttpResponse } from 'msw';
import type { SpendingPoint, SpendingRange, Transaction, Wallet } from '@/types';

/**
 * DEV ONLY — wallet/transactions/spending mocks (VITE_USE_MOCKS=true).
 * Scenario control (tests + manual QA):
 *   - import { setWalletMockScenario } and call setWalletMockScenario('empty' | 'error' | 'ok'), or
 *   - set localStorage 'swiftpay-mock-wallet' to 'empty' | 'error' | 'ok' in the browser.
 * localStorage holds only the dev scenario switch — never financial data.
 */

export type WalletMockScenario = 'ok' | 'empty' | 'error';

let scenario: WalletMockScenario = 'ok';

export function setWalletMockScenario(next: WalletMockScenario): void {
  scenario = next;
}

function currentScenario(): WalletMockScenario {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem('swiftpay-mock-wallet');
    if (stored === 'ok' || stored === 'empty' || stored === 'error') return stored;
  }
  return scenario;
}

const MOCK_WALLET: Wallet = { id: 'w-demo', currency: 'NGN', balance: 24575000 };

/** Shared with the transfers mock so client previews and server checks agree. */
export const MOCK_BALANCE_KOBO: number = MOCK_WALLET.balance;

/**
 * Mutable balance ledger (dev only). Transfers subtract, successful
 * fundings add — so E2E flows observe balance changes without reloads.
 * Resets on page reload like the rest of the mock state.
 */
let balanceDeltaKobo = 0;
export function applyWalletDelta(kobo: number): void {
  balanceDeltaKobo += kobo;
}

const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    reference: 'SWP-88231',
    type: 'fund',
    direction: 'credit',
    status: 'success',
    amount: 18000000,
    fee: 0,
    counterpartyName: 'Paystack',
    narration: 'Salary',
    createdAt: '2026-12-08T09:12:00.000Z',
  },
  {
    id: 't2',
    reference: 'SWP-88210',
    type: 'transfer',
    direction: 'debit',
    status: 'success',
    amount: 2500000,
    fee: 2500,
    counterpartyName: 'Chiamaka Eze',
    narration: 'Transfer to Chiamaka',
    createdAt: '2026-12-08T08:40:00.000Z',
  },
  {
    id: 't3',
    reference: 'SWP-87901',
    type: 'transfer',
    direction: 'debit',
    status: 'success',
    amount: 200000,
    fee: 0,
    counterpartyName: 'MTN',
    narration: 'MTN airtime',
    createdAt: '2026-12-07T18:02:00.000Z',
  },
  {
    id: 't4',
    reference: 'SWP-87855',
    type: 'fund',
    direction: 'credit',
    status: 'pending',
    amount: 845000,
    fee: 0,
    counterpartyName: 'Shoprite',
    narration: 'POS refund',
    createdAt: '2026-12-07T12:20:00.000Z',
  },
  {
    id: 't5',
    reference: 'SWP-87720',
    type: 'withdrawal',
    direction: 'debit',
    status: 'failed',
    amount: 1250000,
    fee: 2500,
    counterpartyName: 'DSTV',
    narration: 'DSTV subscription',
    createdAt: '2026-12-06T20:11:00.000Z',
  },
];

/** Deterministic integer-kobo buckets (no floats anywhere). */
function buildSpending(days: number): SpendingPoint[] {
  const points: SpendingPoint[] = [];
  const today = new Date(2026, 11, 9);
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const seed = (i * 37 + days * 11) % 100;
    points.push({
      date: date.toISOString().slice(0, 10),
      credit: seed % 3 === 0 ? (seed + 40) * 10000 : 0,
      debit: ((seed * 13) % 45 + 5) * 10000,
    });
  }
  return points;
}

function fail(): Response {
  return HttpResponse.json({ code: 'WALLET_UNAVAILABLE', message: 'Wallet service is unavailable. Try again.' }, { status: 500 });
}

export const walletHandlers = [
  http.get('*/wallet/transactions/recent', ({ request }) => {
    const mode = currentScenario();
    if (mode === 'error') return fail();
    if (mode === 'empty') return HttpResponse.json([]);
    const url = new URL(request.url);
    const limit = Math.max(1, Math.min(20, Number(url.searchParams.get('limit') ?? '5') || 5));
    return HttpResponse.json(MOCK_TRANSACTIONS.slice(0, limit));
  }),

  http.get('*/wallet/spending/summary', ({ request }) => {
    if (currentScenario() === 'error') return fail();
    const url = new URL(request.url);
    const range: SpendingRange = url.searchParams.get('range') === '30d' ? '30d' : '7d';
    if (currentScenario() === 'empty') return HttpResponse.json([]);
    return HttpResponse.json(buildSpending(range === '30d' ? 30 : 7));
  }),

  // Registered last so the more specific wallet routes match first.
  http.get('*/wallet', () => {
    if (typeof window !== 'undefined') {
      try {
        // One-shot hook for the token-refresh E2E: the next wallet fetch
        // 401s once (as if the access token expired), then behaves normally.
        if (window.localStorage.getItem('swiftpay-mock-auth') === 'expire-once') {
          window.localStorage.removeItem('swiftpay-mock-auth');
          return HttpResponse.json({ code: 'SESSION_EXPIRED', message: 'Session expired. Please sign in again.' }, { status: 401 });
        }
      } catch {
        // Storage unavailable — serve normally.
      }
    }
    const mode = currentScenario();
    if (mode === 'error') return fail();
    if (mode === 'empty') return HttpResponse.json({ id: 'w-new', currency: 'NGN', balance: 0 } satisfies Wallet);
    return HttpResponse.json({ ...MOCK_WALLET, balance: MOCK_WALLET.balance + balanceDeltaKobo });
  }),
];
