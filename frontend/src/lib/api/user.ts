import { http } from './http';
import type { User } from '@/types/auth';

export interface UpdateProfileRequest {
  name: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** PATCH /users/me — updates the display name. Email is immutable. */
export async function updateProfile(payload: UpdateProfileRequest): Promise<User> {
  const res = await http.patch<User>('/users/me', payload);
  return res.data;
}

/** POST /auth/change-password — rotates the password after verifying the current one. */
export async function changePassword(payload: ChangePasswordRequest): Promise<void> {
  await http.post('/auth/change-password', payload);
}

/**
 * POST /auth/logout-all — revokes every session including this device's.
 * Supported by the mock backend; real backends may not implement it
 * (the UI treats a missing route as "not supported").
 */
export async function logoutAllDevices(): Promise<void> {
  await http.post('/auth/logout-all');
}
