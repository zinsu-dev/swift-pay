import { http, HttpResponse } from 'msw';
import type { AdminTransaction, AdminUser, TransactionDirection, TransactionStatus, TransactionType } from '@/types';

/**
 * DEV ONLY — admin mocks (VITE_USE_MOCKS=true).
 * Scenario control (manual QA):
 *   - set localStorage 'swiftpay-mock-admin' to a scenario name.
 * localStorage holds only the dev scenario switch — never financial data.
 *
 * Covered: 54 users, 120 flagged-capable transactions, filtering,
 * pagination, freeze/unfreeze with reasons, flag/unflag with reasons,
 * 403 for non-admins (scenario 'forbidden'), 409 on stale transitions
 * ('conflict' scenario or genuinely stale state), and 500s ('error').
 */

export type AdminMockScenario = 'ok' | 'forbidden' | 'error' | 'conflict';

function currentScenario(): AdminMockScenario {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem('swiftpay-mock-admin');
    if (stored === 'forbidden' || stored === 'error' || stored === 'conflict') return stored;
  }
  return 'ok';
}

/** Deterministic RNG so mock data is stable across reloads (good for E2E). */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ['Adaeze', 'Tunde', 'Fatima', 'Emeka', 'Aisha', 'Chiamaka', 'Ibrahim', 'Ngozi', 'Seun', 'Hauwa', 'Blessing', 'David', 'Grace', 'Femi', 'Kemi', 'Olumide', 'Zainab', 'Ifeanyi'];
const LAST = ['Okafor', 'Bakare', 'Bello', 'Nwosu', 'Musa', 'Eze', 'Danjuma', 'Felix', 'Adeleke', 'Sani', 'Adeyemi', 'Mark', 'Johnson', 'Obi', 'Adeyeye', 'Ogunleye'];
const NARRATIONS = ['Wallet funding', 'Airtime top-up', 'Grocery run', 'Salary payout', 'POS refund', 'Data bundle', 'Food delivery', 'Ride fare', 'Online shopping', 'Bill payment', 'School fees', 'Rent transfer'];
const COUNTERPARTIES = ['Paystack', 'Flutterwave', 'MTN Nigeria', 'DSTV', 'Shoprite', 'Jumia', 'Uber', 'Bolt', 'Netflix', 'Spotify', 'Kuda MFB', 'GTBank', 'First Bank', 'Zenith Bank', 'Access Bank', 'OPay', 'Moniepoint', 'Spectranet'];
const FLAG_REASONS = ['Unusual velocity for this account.', 'Amount far above customer profile.', 'Counterparty on internal watchlist.'];
const FREEZE_REASONS = ['Suspected account takeover — BVN mismatch on file.', 'Multiple failed PIN attempts with new device.', 'Pending KYC remediation requested by compliance.'];

const DAY_MS = 86_400_000;
const BASE_MS = Date.parse('2026-12-09T10:00:00.000Z');
const MOCK_ADMIN_NAME = 'Adaeze Admin';

interface StoredAdminUser extends AdminUser {
  createdAtMs: number;
}

function buildUsers(): StoredAdminUser[] {
  const rand = mulberry32(20261209);
  const users: StoredAdminUser[] = [
    {
      id: 'u-admin', name: 'Adaeze Admin', email: 'admin@swiftpay.ng', role: 'admin', status: 'active',
      walletBalance: 1_250_000, createdAt: new Date(BASE_MS - 400 * DAY_MS).toISOString(),
      createdAtMs: BASE_MS - 400 * DAY_MS, lastLoginAt: new Date(BASE_MS - 3_600_000).toISOString(),
    },
    {
      id: 'u-demo', name: 'Demo User', email: 'demo@swiftpay.ng', role: 'user', status: 'active',
      walletBalance: 24_575_000, createdAt: new Date(BASE_MS - 300 * DAY_MS).toISOString(),
      createdAtMs: BASE_MS - 300 * DAY_MS, lastLoginAt: new Date(BASE_MS - 7_200_000).toISOString(),
    },
  ];
  for (let i = 0; i < 52; i += 1) {
    const first = FIRST[Math.floor(rand() * FIRST.length)] as string;
    const last = LAST[Math.floor(rand() * LAST.length)] as string;
    const n = i + 1;
    const statusRoll = rand();
    const status = statusRoll < 0.8 ? 'active' : statusRoll < 0.92 ? 'frozen' : 'pending';
    const createdAtMs = BASE_MS - Math.floor(rand() * 400) * DAY_MS - Math.floor(rand() * DAY_MS);
    const frozen = status === 'frozen';
    users.push({
      id: `u-${100 + n}`,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${n}@example.com`,
      role: n === 52 ? 'admin' : 'user',
      status,
      walletBalance: Math.floor(rand() * 5_000_000) * 100,
      createdAt: new Date(createdAtMs).toISOString(),
      createdAtMs,
      lastLoginAt: rand() < 0.85 ? new Date(createdAtMs + Math.floor(rand() * (BASE_MS - createdAtMs))).toISOString() : null,
      ...(frozen
        ? {
            frozenBy: MOCK_ADMIN_NAME,
            frozenAt: new Date(createdAtMs + DAY_MS).toISOString(),
            frozenReason: FREEZE_REASONS[Math.floor(rand() * FREEZE_REASONS.length)],
          }
        : {}),
    });
  }
  return users;
}

function buildTransactions(users: StoredAdminUser[]): AdminTransaction[] {
  const rand = mulberry32(987654321);
  const list: AdminTransaction[] = [];
  const nonAdmins = users.filter((u) => u.role !== 'admin');
  for (let i = 0; i < 120; i += 1) {
    const owner = nonAdmins[Math.floor(rand() * nonAdmins.length)] as StoredAdminUser;
    const roll = rand();
    const type: TransactionType = roll < 0.4 ? 'transfer' : roll < 0.7 ? 'fund' : 'withdrawal';
    const direction: TransactionDirection = type === 'fund' ? 'credit' : 'debit';
    const statusRoll = rand();
    const status: TransactionStatus = statusRoll < 0.8 ? 'success' : statusRoll < 0.9 ? 'pending' : 'failed';
    const flagged = rand() < 0.1;
    list.push({
      id: `atx-${i + 1}`,
      reference: `SWP-${77000 + i}`,
      type,
      direction,
      status,
      amount: (2_000 + Math.floor(rand() * 480_000)) * 100,
      fee: type === 'fund' ? 0 : 2_500,
      counterpartyName: COUNTERPARTIES[Math.floor(rand() * COUNTERPARTIES.length)],
      narration: NARRATIONS[Math.floor(rand() * NARRATIONS.length)],
      createdAt: new Date(BASE_MS - Math.floor(rand() * 60) * DAY_MS - Math.floor(rand() * DAY_MS)).toISOString(),
      userId: owner.id,
      userName: owner.name,
      flagged,
      ...(flagged
        ? {
            flagReason: FLAG_REASONS[Math.floor(rand() * FLAG_REASONS.length)],
            flaggedBy: MOCK_ADMIN_NAME,
            flaggedAt: new Date(BASE_MS - Math.floor(rand() * 10) * DAY_MS).toISOString(),
          }
        : {}),
    });
  }
  return list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

const USERS = buildUsers();
const USER_INDEX = new Map(USERS.map((u) => [u.id, u]));
const TRANSACTIONS = buildTransactions(USERS);

function toAdminUser(u: StoredAdminUser): AdminUser {
  const { createdAtMs: _createdAtMs, ...rest } = u;
  void _createdAtMs;
  return rest;
}

function forbidden(): Response {
  return HttpResponse.json({ code: 'FORBIDDEN', message: 'You do not have permission to do that.' }, { status: 403 });
}

function serverError(): Response {
  return HttpResponse.json({ code: 'ADMIN_UNAVAILABLE', message: 'The admin service is unavailable. Try again.' }, { status: 500 });
}

function gate(): Response | null {
  const mode = currentScenario();
  if (mode === 'forbidden') return forbidden();
  if (mode === 'error') return serverError();
  return null;
}

function conflict(message: string): Response {
  return HttpResponse.json({ code: 'STATE_CONFLICT', message }, { status: 409 });
}

function asReason(body: unknown): { reason?: unknown } {
  if (typeof body !== 'object' || body === null) return {};
  return body as { reason?: unknown };
}

function validReason(reason: unknown): reason is string {
  return typeof reason === 'string' && reason.trim().length >= 10 && reason.trim().length <= 200;
}

export const adminHandlers = [
  http.get('*/admin/stats', () => {
    const gated = gate();
    if (gated) return gated;
    const activeUsers = USERS.filter((u) => u.status === 'active').length;
    const frozenUsers = USERS.filter((u) => u.status === 'frozen').length;
    const successful = TRANSACTIONS.filter((t) => t.status === 'success');
    return HttpResponse.json({
      totalUsers: USERS.length,
      activeUsers,
      frozenUsers,
      totalVolume: successful.reduce((sum, t) => sum + t.amount, 0),
      pendingCount: TRANSACTIONS.filter((t) => t.status === 'pending').length,
      failedCount: TRANSACTIONS.filter((t) => t.status === 'failed').length,
      flaggedCount: TRANSACTIONS.filter((t) => t.flagged).length,
    });
  }),

  http.get('*/admin/users', ({ request }) => {
    const gated = gate();
    if (gated) return gated;
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = url.searchParams.get('status');
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get('pageSize') ?? '10') || 10));

    const filtered = USERS.filter((u) => {
      if (status && status !== 'all' && u.status !== status) return false;
      if (search && !u.name.toLowerCase().includes(search) && !u.email.toLowerCase().includes(search)) return false;
      return true;
    });
    const total = filtered.length;
    const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(toAdminUser);
    return HttpResponse.json({ items, page, pageSize, total });
  }),

  http.get('*/admin/users/:id', ({ params }) => {
    const gated = gate();
    if (gated) return gated;
    const found = USER_INDEX.get(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: "We couldn't find that user." }, { status: 404 });
    const recentTransactions = TRANSACTIONS.filter((t) => t.userId === found.id).slice(0, 5);
    return HttpResponse.json({ ...toAdminUser(found), recentTransactions });
  }),

  http.post('*/admin/users/:id/freeze', async ({ params, request }) => {
    const gated = gate();
    if (gated) return gated;
    const found = USER_INDEX.get(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: "We couldn't find that user." }, { status: 404 });
    if (found.role === 'admin') {
      return HttpResponse.json({ code: 'CANNOT_FREEZE_ADMIN', message: 'Admin accounts cannot be frozen.' }, { status: 403 });
    }
    const { reason } = asReason(await request.json().catch(() => null));
    if (!validReason(reason)) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'A reason between 10 and 200 characters is required.',
          fieldErrors: { reason: 'Give a reason between 10 and 200 characters.' },
        },
        { status: 422 },
      );
    }
    if (found.status === 'frozen' || currentScenario() === 'conflict') {
      return conflict('This user is already frozen. Refresh to see the latest state.');
    }
    found.status = 'frozen';
    found.frozenBy = MOCK_ADMIN_NAME;
    found.frozenAt = new Date().toISOString();
    found.frozenReason = reason.trim();
    return HttpResponse.json(toAdminUser(found));
  }),

  http.post('*/admin/users/:id/unfreeze', ({ params }) => {
    const gated = gate();
    if (gated) return gated;
    const found = USER_INDEX.get(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: "We couldn't find that user." }, { status: 404 });
    if (found.status !== 'frozen' || currentScenario() === 'conflict') {
      return conflict('This user is not frozen. Refresh to see the latest state.');
    }
    found.status = 'active';
    delete found.frozenBy;
    delete found.frozenAt;
    delete found.frozenReason;
    return HttpResponse.json(toAdminUser(found));
  }),

  http.get('*/admin/transactions', ({ request }) => {
    const gated = gate();
    if (gated) return gated;
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const type = url.searchParams.get('type');
    const flaggedOnly = url.searchParams.get('flagged') === 'true';
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get('pageSize') ?? '10') || 10));

    const filtered = TRANSACTIONS.filter((t) => {
      if (status && status !== 'all' && t.status !== status) return false;
      if (type && type !== 'all' && t.type !== type) return false;
      if (flaggedOnly && !t.flagged) return false;
      const day = t.createdAt.slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (
        search &&
        !t.reference.toLowerCase().includes(search) &&
        !(t.counterpartyName ?? '').toLowerCase().includes(search) &&
        !t.userName.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    });
    const total = filtered.length;
    const items = filtered.slice((page - 1) * pageSize, page * pageSize);
    return HttpResponse.json({ items, page, pageSize, total });
  }),

  http.post('*/admin/transactions/:id/flag', async ({ params, request }) => {
    const gated = gate();
    if (gated) return gated;
    const found = TRANSACTIONS.find((t) => t.id === String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: "We couldn't find that transaction." }, { status: 404 });
    const { reason } = asReason(await request.json().catch(() => null));
    if (!validReason(reason)) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'A reason between 10 and 200 characters is required.',
          fieldErrors: { reason: 'Give a reason between 10 and 200 characters.' },
        },
        { status: 422 },
      );
    }
    if (found.flagged || currentScenario() === 'conflict') {
      return conflict('This transaction is already flagged. Refresh to see the latest state.');
    }
    found.flagged = true;
    found.flagReason = (reason as string).trim();
    found.flaggedBy = MOCK_ADMIN_NAME;
    found.flaggedAt = new Date().toISOString();
    return HttpResponse.json(found);
  }),

  http.post('*/admin/transactions/:id/unflag', ({ params }) => {
    const gated = gate();
    if (gated) return gated;
    const found = TRANSACTIONS.find((t) => t.id === String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: "We couldn't find that transaction." }, { status: 404 });
    if (!found.flagged || currentScenario() === 'conflict') {
      return conflict('This transaction is not flagged. Refresh to see the latest state.');
    }
    found.flagged = false;
    delete found.flagReason;
    delete found.flaggedBy;
    delete found.flaggedAt;
    return HttpResponse.json(found);
  }),
];
