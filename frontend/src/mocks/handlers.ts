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

function issueSession(user: User): { accessToken: string; user: User } {
  mockToken = `mock-token-${Math.random().toString(36).slice(2)}`;
  mockUser = user;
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
    mockToken = null;
    mockUser = null;
    return HttpResponse.json({});
  }),

  http.post('*/auth/refresh', () => {
    if (!mockToken || !mockUser) {
      return HttpResponse.json(
        { code: 'SESSION_EXPIRED', message: 'Session expired. Please sign in again.' },
        { status: 401 },
      );
    }
    return HttpResponse.json(issueSession(mockUser));
  }),

  http.post('*/auth/verify-email', async ({ request }) => {
    const body = (await request.json()) as { token?: unknown };
    if (body.token !== 'valid-token') {
      return HttpResponse.json({ code: 'INVALID_TOKEN', message: 'This link is invalid or expired.' }, { status: 400 });
    }
    return HttpResponse.json({ verified: true });
  }),

  http.post('*/auth/resend-verification', () => HttpResponse.json({ sent: true })),
];
