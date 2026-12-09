import { useEffect } from 'react';
import { refresh } from '@/lib/api/auth';
import type { AuthStatus } from '@/types/auth';
import { useAuthStore } from './authStore';

/**
 * Session bootstrap — runs once on app load. Calls /auth/refresh (httpOnly
 * cookie) to restore the session; status stays "loading" (splash) until it
 * resolves either way.
 */
export function useBootstrapAuth(): AuthStatus {
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    let cancelled = false;
    refresh()
      .then(({ accessToken, user }) => {
        if (!cancelled) useAuthStore.getState().setSession(accessToken, user);
      })
      .catch(() => {
        if (!cancelled) useAuthStore.getState().clearSession();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return status;
}
