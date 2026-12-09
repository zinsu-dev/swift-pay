import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { register } from '@/lib/api/auth';
import type { ApiError } from '@/types/api';
import type { AuthResponse, RegisterRequest } from '@/types/auth';
import { useAuthStore } from './authStore';

/** Register mutation — stores the session in memory on success. */
export function useRegister(): UseMutationResult<AuthResponse, ApiError, RegisterRequest> {
  return useMutation<AuthResponse, ApiError, RegisterRequest>({
    mutationFn: register,
    onSuccess: ({ accessToken, user }) => {
      useAuthStore.getState().setSession(accessToken, user);
    },
  });
}
