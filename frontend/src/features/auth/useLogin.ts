import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { login } from '@/lib/api/auth';
import type { ApiError } from '@/types/api';
import type { AuthResponse, LoginRequest } from '@/types/auth';
import { useAuthStore } from './authStore';

/** Login mutation — stores the session in memory on success. */
export function useLogin(): UseMutationResult<AuthResponse, ApiError, LoginRequest> {
  return useMutation<AuthResponse, ApiError, LoginRequest>({
    mutationFn: login,
    onSuccess: ({ accessToken, user }) => {
      useAuthStore.getState().setSession(accessToken, user);
    },
  });
}
