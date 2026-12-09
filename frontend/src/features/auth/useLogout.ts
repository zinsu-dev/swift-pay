import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { queryClient } from '@/app/queryClient';
import { logout } from '@/lib/api/auth';
import type { ApiError } from '@/types/api';
import { useAuthStore } from './authStore';

/**
 * Logout mutation — calls the API, then always clears the store and the
 * query cache (even if the API call itself failed).
 */
export function useLogout(): UseMutationResult<void, ApiError, void> {
  return useMutation<void, ApiError, void>({
    mutationFn: () => logout(),
    onSettled: () => {
      useAuthStore.getState().clearSession();
      queryClient.clear();
    },
  });
}
