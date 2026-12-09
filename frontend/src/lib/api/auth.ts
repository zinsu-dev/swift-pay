import { http } from './http';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  VerifyEmailResponse,
} from '@/types/auth';

/** POST /auth/register — creates the account and returns a session. */
export async function register(data: RegisterRequest): Promise<AuthResponse> {
  const res = await http.post<AuthResponse>('/auth/register', data);
  return res.data;
}

/** POST /auth/login — returns a session; 401 never reveals which field was wrong. */
export async function login(data: LoginRequest): Promise<AuthResponse> {
  const res = await http.post<AuthResponse>('/auth/login', data);
  return res.data;
}

/** POST /auth/logout — clears the server session (httpOnly cookie). */
export async function logout(): Promise<void> {
  await http.post('/auth/logout');
}

/**
 * POST /auth/refresh — rotates the access token via the httpOnly cookie.
 * Excluded from 401 retry handling, so it can never recurse.
 */
export async function refresh(): Promise<AuthResponse> {
  const res = await http.post<AuthResponse>('/auth/refresh');
  return res.data;
}

/** POST /auth/verify-email — confirms an address from a magic link token. */
export async function verifyEmail(token: string): Promise<VerifyEmailResponse> {
  const res = await http.post<VerifyEmailResponse>('/auth/verify-email', { token });
  return res.data;
}

/** POST /auth/resend-verification — re-sends the verification email. */
export async function resendVerification(email: string): Promise<{ sent: boolean }> {
  const res = await http.post<{ sent: boolean }>('/auth/resend-verification', { email });
  return res.data;
}
