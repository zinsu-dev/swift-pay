import { http, HttpResponse } from 'msw';
import { getFundingDetail } from './funding';
import type { Transaction, TransactionDirection, TransactionStatus, TransactionType } from '@/types';

/**
 * DEV ONLY — transaction list/detail mocks (VITE_USE_MOCKS=true).
 * Scenario control (tests + manual QA):
 *   - import { setTransactionsMockScenario } and call it, or
 *   - set localStorage 'swiftpay-mock-transactions' to 'empty' | 'error' | 'ok'.
 * Pending transactions flip to success after 2 detail polls so the
 * drawer polling flow can be exercised without a backend.
 */

export type TransactionsMockScenario = 'ok' | 'empty' | 'error';

let scenario: TransactionsMockScenario = 'ok';

export function setTransactionsMockScenario(next: TransactionsMockScenario): void {
  scenario = next;
}

function currentScenario(): TransactionsMockScenario {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem('swiftpay-mock-transactions');
    if (stored === 'ok' || stored === 'empty' || stored === 'error') return stored;
  }
  return scenario;
}

const NAMES = [
  'Chiamaka Eze', 'Tunde Bakare', 'Fatima Bello', 'Emeka Nwosu', 'Aisha Musa',
  'Paystack', 'Flutterwave', 'MTN Nigeria', 'DSTV', 'Shoprite', 'Jumia', 'Uber',
  'Bolt', 'Netflix', 'Spotify', 'Kuda MFB', 'GTBank', 'First Bank', 'Zenith Bank',
  'Access Bank', 'OPay', 'Moniepoint', 'Ibrahim Danjuma', 'Ngozi Felix',
  'Seun Adeleke', 'Hauwa Sani', 'Blessing Ola', 'David Mark', 'Grace Adeyemi', 'Femi Johnson',
];

const NARRATIONS = [
  'Wallet top-up', 'Airtime top-up', 'Salary payout', 'POS refund', 'Subscription',
  'Data bundle', 'Food delivery', 'Ride fare', 'Online shopping', 'Freelance payout',
  'Savings deposit', 'Electricity bill',
];

const FAILURE_REASONS = [
  'Insufficient funds at the receiving bank.',
  'Network timeout — you were not debited.',
  'Receiving account rejected the transfer.',
];

const BASE_MS = Date.parse('2026-12-09T10:00:00.000Z');

function buildTransactions(): Transaction[] {
  const list: Transaction[] = [];
  for (let i = 0; i < 44; i++) {
    const type: TransactionType = i % 4 === 0 ? 'fund' : i % 4 === 3 ? 'withdrawal' : 'transfer';
    const direction: TransactionDirection =
      type === 'fund' ? 'credit' : type === 'withdrawal' ? 'debit' : i % 2 === 0 ? 'credit' : 'debit';
    const status: TransactionStatus = i % 11 === 5 ? 'pending' : i % 9 === 4 ? 'failed' : 'success';
    list.push({
      id: `tx-${i + 1}`,
      reference: `SWP-${88400 - i}`,
      type,
      direction,
      status,
      amount: (5000 + ((i * 7919) % 48000)) * 100,
      fee: type === 'fund' ? 0 : 2500,
      counterpartyName: NAMES[(i * 7) % NAMES.length],
      narration: NARRATIONS[(i * 3) % NARRATIONS.length],
      ...(status === 'failed' ? { failureReason: FAILURE_REASONS[i % FAILURE_REASONS.length] } : {}),
      createdAt: new Date(BASE_MS - i * 36 * 3_600_000).toISOString(),
    });
  }
  return list;
}

const MOCK_TRANSACTIONS = buildTransactions();
const pollCounts = new Map<string, number>();

/**
 * Prepend a created transaction (transfers/funding) so the shared list
 * and detail routes reflect it. Newest first, matching list ordering.
 */
export function recordTransaction(txn: Transaction): void {
  MOCK_TRANSACTIONS.unshift(txn);
}

function notFound(): Response {
  return HttpResponse.json({ code: 'NOT_FOUND', message: "We couldn't find that transaction." }, { status: 404 });
}

function serverError(): Response {
  return HttpResponse.json({ code: 'TXN_UNAVAILABLE', message: 'Transactions are unavailable. Try again.' }, { status: 500 });
}

export const transactionHandlers = [
  http.get('*/wallet/transactions', ({ request }) => {
    if (currentScenario() === 'error') return serverError();
    if (currentScenario() === 'empty') {
      return HttpResponse.json({ items: [], page: 1, pageSize: 10, total: 0 });
    }
    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const search = (url.searchParams.get('search') ?? '').toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get('pageSize') ?? '10') || 10));

    const filtered = MOCK_TRANSACTIONS.filter((txn) => {
      if (type && txn.type !== type) return false;
      if (status && txn.status !== status) return false;
      const day = txn.createdAt.slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (search && !txn.reference.toLowerCase().includes(search) && !(txn.counterpartyName ?? '').toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

    const total = filtered.length;
    const items = filtered.slice((page - 1) * pageSize, page * pageSize);
    return HttpResponse.json({ items, page, pageSize, total });
  }),

  http.get('*/wallet/transactions/:id', ({ params }) => {
    const id = String(params.id);
    // Funding records (FND-*) are resolved from the funding store so the
    // callback polling flow works against the same route.
    const funding = getFundingDetail(id);
    if (funding) {
      if ('error' in funding) {
        return funding.error === 'server-error' ? serverError() : notFound();
      }
      return HttpResponse.json(funding.transaction);
    }
    const found = MOCK_TRANSACTIONS.find((txn) => txn.id === id || txn.reference.toLowerCase() === id.toLowerCase());
    if (!found) return notFound();
    if (currentScenario() === 'error') return serverError();
    if (found.status === 'pending') {
      const polls = (pollCounts.get(found.id) ?? 0) + 1;
      pollCounts.set(found.id, polls);
      if (polls >= 2) return HttpResponse.json({ ...found, status: 'success' });
    }
    return HttpResponse.json(found);
  }),
];
