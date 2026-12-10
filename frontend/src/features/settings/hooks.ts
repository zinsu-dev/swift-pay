import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { queryClient } from '@/app/queryClient';
import { changePassword, logoutAllDevices, updateProfile, type UpdateProfileRequest } from '@/lib/api/user';
import type { ApiError } from '@/types/api';
import type { User } from '@/types/auth';
import { useAuthStore } from '@/features/auth/authStore';

export interface ChangePasswordVars {
  currentPassword: string;
  newPassword: string;
}

/** Update the display name, then refresh the cached session user. */
export function useUpdateProfile(): UseMutationResult<User, ApiError, UpdateProfileRequest> {
  return useMutation<User, ApiError, UpdateProfileRequest>({
    mutationFn: (payload) => updateProfile(payload),
    retry: 0,
    onSuccess: (user) => {
      const token = useAuthStore.getState().accessToken;
      if (token) useAuthStore.getState().setSession(token, user);
    },
  });
}

/** Rotate the password. Never optimistic — the server validates first. */
export function useChangePassword(): UseMutationResult<void, ApiError, ChangePasswordVars> {
  return useMutation<void, ApiError, ChangePasswordVars>({
    mutationFn: ({ currentPassword, newPassword }) => changePassword({ currentPassword, newPassword }),
    retry: 0,
  });
}

/** Revoke every session, then clear local state like a normal logout. */
export function useLogoutAllDevices(): UseMutationResult<void, ApiError, void> {
  return useMutation<void, ApiError, void>({
    mutationFn: () => logoutAllDevices(),
    retry: 0,
    onSettled: () => {
      useAuthStore.getState().clearSession();
      queryClient.clear();
    },
  });
}
