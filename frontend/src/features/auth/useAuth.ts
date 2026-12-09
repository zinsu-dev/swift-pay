import { useAuthStore } from './authStore';
import type { AuthStatus, User } from '@/types/auth';

export interface AuthSnapshot {
  user: User | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

/** Reactive auth snapshot: user, status, and role helpers. */
export function useAuth(): AuthSnapshot {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  return {
    user,
    status,
    isAuthenticated: status === 'authenticated',
    isAdmin: user?.role === 'admin',
  };
}
