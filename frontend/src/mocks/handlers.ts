import { http, HttpResponse } from 'msw';
import type { User } from '@/types/auth';

/**
 * DEV ONLY — mock backend used when VITE_USE_MOCKS=true.
 * Covers: success, invalid credentials (401), validation errors (422),
 * invalid verify tokens (400), and refresh failure (cleared session → 401).
 *
 * Demo accounts: demo@swiftpay.ng / Demo1234 (user),
 *                 admin@swiftpay.ng / Admin1234 (admin).
 */

const DEMO_USER: User = { id: 'u-demo', name: 'Demo User', email: 'demo@swiftpay.ng', role: 'user', status: 'active' };
const ADMIN_USER: User = { id: 'u-admin', name: 'Admin User', email: 'admin@swiftpay.ng', role: 'admin', status: 'active' };

interface StoredCredential {
  user: User;
  password: string;
}

const credentials = new Map<string, StoredCredential>([
  [DEMO_USER.email, { user: DEMO_USER, password: 'Demo1234' }],
  [ADMIN_USER.email, { user: ADMIN_USER, password: 'Admin1234' }],
]);

let mockToken: string | null = null;
let mockUser: User | null = null;

const SESSION_KEY = 'swiftpay-mock-session';

/**
 * Persist the mock session in localStorage (dev mocks only — the real app
 * never touches storage for tokens). This mirrors a real httpOnly refresh
 * cookie: it survives reloads AND is visible to every tab on the origin,
 * which is what lets authenticated Lighthouse runs and multi-tab flows
 * work. Cleared on logout.
 */
function saveMockSession(): void {
  try {
    if (typeof window !== 'undefined' && mockToken && mockUser) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify({ token: mockToken, user: mockUser }));
    }
  } catch {
    // Storage unavailable — sessions simply won't survive reloads.
  }
}

function restoreMockSession(): boolean {
  if (mockToken && mockUser) return true;
  try {
    if (typeof window === 'undefined') return false;
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { token?: unknown; user?: unknown };
    if (typeof parsed.token !== 'string' || typeof parsed.user !== 'object' || parsed.user === null) return false;
    mockToken = parsed.token;
    mockUser = parsed.user as User;
    return true;
  } catch {
    return false;
  }
}

function clearMockSession(): void {
  mockToken = null;
  mockUser = null;
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage unavailable — nothing to clear.
  }
}

/** E2E hook (dev mocks only): counts refresh calls so tests can assert single-flight behavior. */
function countRefreshCall(): void {
  try {
    if (typeof window !== 'undefined') {
      const w = window as unknown as { __mswRefreshCalls?: number };
      w.__mswRefreshCalls = (w.__mswRefreshCalls ?? 0) + 1;
    }
  } catch {
    // Non-browser context — counting unavailable, behaviour unaffected.
  }
}

function issueSession(user: User): { accessToken: string; user: User } {
  mockToken = `mock-token-${Math.random().toString(36).slice(2)}`;
  mockUser = user;
  saveMockSession();
  return { accessToken: mockToken, user };
}

function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const authHandlers = [
  http.post('*/auth/register', async ({ request }) => {
    const body = (await request.json()) as { name?: unknown; email?: unknown; password?: unknown };
    const fieldErrors: Record<string, string> = {};

    const name = body.name;
    const emailRaw = body.email;
    const password = body.password;

    if (typeof name !== 'string' || name.trim().length < 2) fieldErrors['name'] = 'Enter your full name.';
    if (!isValidEmail(emailRaw)) fieldErrors['email'] = 'Enter a valid email address.';
    else if (credentials.has(emailRaw.toLowerCase())) fieldErrors['email'] = 'This email is already registered.';
    if (typeof password !== 'string' || password.length < 8) fieldErrors['password'] = 'Use at least 8 characters.';

    if (Object.keys(fieldErrors).length > 0) {
      return HttpResponse.json(
        { code: 'VALIDATION_ERROR', message: 'Validation failed.', fieldErrors },
        { status: 422 },
      );
    }

    const email = (emailRaw as string).toLowerCase();
    const user: User = { id: `u-${Date.now()}`, name: (name as string).trim(), email, role: 'user', status: 'pending' };
    credentials.set(email, { user, password: password as string });
    return HttpResponse.json(issueSession(user), { status: 201 });
  }),

  http.post('*/auth/login', async ({ request }) => {
    const body = (await request.json()) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email.toLowerCase() : '';
    const found = credentials.get(email);
    if (!found || typeof body.password !== 'string' || found.password !== body.password) {
      return HttpResponse.json({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' }, { status: 401 });
    }
    return HttpResponse.json(issueSession(found.user));
  }),

  http.post('*/auth/logout', () => {
    clearMockSession();
    return HttpResponse.json({});
  }),

  http.post('*/auth/refresh', () => {
    countRefreshCall();
    if (!mockToken || !mockUser) restoreMockSession();
    const token = mockToken;
    const user = mockUser;
    if (token === null || user === null) {
      return HttpResponse.json(
        { code: 'SESSION_EXPIRED', message: 'Session expired. Please sign in again.' },
        { status: 401 },
      );
    }
    return HttpResponse.json(issueSession(user));
  }),

  http.post('*/auth/verify-email', async ({ request }) => {
    const body = (await request.json()) as { token?: unknown };
    if (body.token !== 'valid-token') {
      return HttpResponse.json({ code: 'INVALID_TOKEN', message: 'This link is invalid or expired.' }, { status: 400 });
    }
    return HttpResponse.json({ verified: true });
  }),

  http.post('*/auth/resend-verification', () => HttpResponse.json({ sent: true })),

  http.patch('*/users/me', async ({ request }) => {
    if (!mockUser) {
      return HttpResponse.json({ code: 'UNAUTHENTICATED', message: 'Please sign in again.' }, { status: 401 });
    }
    const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (name.length < 2) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Enter your full name.',
          fieldErrors: { name: 'Enter your full name.' },
        },
        { status: 422 },
      );
    }
    mockUser = { ...mockUser, name };
    const stored = credentials.get(mockUser.email);
    if (stored) stored.user = mockUser;
    return HttpResponse.json(mockUser);
  }),

  http.post('*/auth/change-password', async ({ request }) => {
    if (!mockUser) {
      return HttpResponse.json({ code: 'UNAUTHENTICATED', message: 'Please sign in again.' }, { status: 401 });
    }
    const body = (await request.json().catch(() => null)) as { currentPassword?: unknown; newPassword?: unknown } | null;
    const stored = credentials.get(mockUser.email);
    if (typeof body?.currentPassword !== 'string' || body.currentPassword !== stored?.password) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Your current password is incorrect.',
          fieldErrors: { currentPassword: 'Your current password is incorrect.' },
        },
        { status: 422 },
      );
    }
    if (typeof body?.newPassword !== 'string' || body.newPassword.length < 12) {
      return HttpResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Use at least 12 characters.',
          fieldErrors: { newPassword: 'Use at least 12 characters.' },
        },
        { status: 422 },
      );
    }
    if (stored) stored.password = body.newPassword;
    return HttpResponse.json({});
  }),

  http.post('*/auth/logout-all', () => {
    clearMockSession();
    return HttpResponse.json({});
  }),
];
