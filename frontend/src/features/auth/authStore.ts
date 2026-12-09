import { create } from 'zustand';
import type { AuthStatus, User } from '@/types/auth';

export interface AuthState {
  user: User | null;
  /** In-memory only. Never persisted to localStorage/sessionStorage. */
  accessToken: string | null;
  status: AuthStatus;
  setSession: (accessToken: string, user: User) => void;
  clearSession: () => void;
}

/** Auth store — the access token lives here (memory) and nowhere else. */
export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  accessToken: null,
  status: 'loading',
  setSession: (accessToken, user) => set({ accessToken, user, status: 'authenticated' }),
  clearSession: () => set({ user: null, accessToken: null, status: 'unauthenticated' }),
}));
