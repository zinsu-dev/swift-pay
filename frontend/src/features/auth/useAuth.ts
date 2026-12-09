import { useAuthStore } from './authStore';

/** Reactive auth snapshot: user, status, and role helpers. */
export function useAuth(): {
  user: ReturnType<typeof userSelector>;
  status: ReturnType<typeof statusSelector>;
  isAuthenticated: boolean;
  isAdmin: boolean;
} {
  const user = useAuthStore(userSelector);
  const status = useAuthStore(statusSelector);
  return {
    user,
    status,
    isAuthenticated: status === 'authenticated',
    isAdmin: user?.role === 'admin',
  };
}

function userSelector(state: { user: import('@/types/auth').User | null }): import('@/types/auth').User | null {
  return state.user;
}

function statusSelector(state: { status: import('@/types/auth').AuthStatus }): import('@/types/auth').AuthStatus {
  return state.status;
}
