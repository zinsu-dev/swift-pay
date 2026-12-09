import { describe, expect, it, vi, beforeEach } from 'vitest';
import AxiosMockAdapter from 'axios-mock-adapter';
import { queryClient } from '@/app/queryClient';
import { useAuthStore } from '@/features/auth/authStore';
import type { User } from '@/types/auth';
import { http, setAuthExpiredHandler } from './http';

const DEMO_USER: User = {
  id: 'u-demo',
  name: 'Demo User',
  email: 'demo@swiftpay.ng',
  role: 'user',
  status: 'active',
};

describe('http refresh queue', () => {
  const mock = new AxiosMockAdapter(http);
  const onExpired = vi.fn();

  beforeEach(() => {
    mock.reset();
    onExpired.mockClear();
    setAuthExpiredHandler(onExpired);
    useAuthStore.getState().setSession('expired-token', DEMO_USER);
    queryClient.clear();
  });

  it('retries 3 parallel 401s with exactly ONE refresh call', async () => {
    mock.onGet('/protected').replyOnce(401);
    mock.onGet('/protected').replyOnce(401);
    mock.onGet('/protected').replyOnce(401);
    mock.onGet('/protected').reply(200, { ok: true });
    mock.onPost('/auth/refresh').reply(200, { accessToken: 'fresh-token', user: DEMO_USER });

    const results = await Promise.all([http.get('/protected'), http.get('/protected'), http.get('/protected')]);

    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(mock.history.post.filter((req) => req.url === '/auth/refresh')).toHaveLength(1);
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('attaches the bearer token and idempotency key per request', async () => {
    mock.onGet('/ping').reply(200, { ok: true });

    await http.get('/ping', { idempotencyKey: 'key-123' });

    const sent = mock.history.get[0];
    expect(sent.headers?.['Authorization']).toBe('Bearer expired-token');
    expect(sent.headers?.['Idempotency-Key']).toBe('key-123');
  });

  it('failed refresh clears auth + cache and notifies exactly once', async () => {
    queryClient.setQueryData(['wallet'], { balanceKobo: 1 });
    mock.onGet('/protected').reply(401);
    mock.onPost('/auth/refresh').reply(401, { code: 'SESSION_EXPIRED', message: 'Session expired.' });

    await expect(http.get('/protected')).rejects.toMatchObject({ code: 'SESSION_EXPIRED' });

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(queryClient.getQueryData(['wallet'])).toBeUndefined();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('does not refresh for the login endpoint itself', async () => {
    mock.onPost('/auth/login').reply(401, { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' });

    await expect(http.post('/auth/login', {})).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(mock.history.post.filter((req) => req.url === '/auth/refresh')).toHaveLength(0);
  });
});
