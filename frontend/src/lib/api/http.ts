import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { queryClient } from '@/app/queryClient';
import { useAuthStore } from '@/features/auth/authStore';
import type { ApiError } from '@/types/api';
import type { AuthResponse } from '@/types/auth';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Opt-in idempotency key, sent as the Idempotency-Key header. */
    idempotencyKey?: string;
  }
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const AUTH_EXCLUDED = ['/auth/login', '/auth/register', '/auth/refresh'];

function isAuthEndpoint(url: string | undefined): boolean {
  if (!url) return false;
  return AUTH_EXCLUDED.some((path) => url.includes(path));
}

type AuthExpiredHandler = () => void;

let authExpiredHandler: AuthExpiredHandler = () => {
  if (typeof window !== 'undefined') window.location.href = '/login';
};

/** Override the failed-refresh redirect (used by tests to avoid navigation). */
export function setAuthExpiredHandler(handler: AuthExpiredHandler): void {
  authExpiredHandler = handler;
}

/**
 * Authenticated HTTP client. Refresh token travels as an httpOnly cookie
 * (withCredentials); the access token lives in memory in the auth store.
 */
export const http: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL as string | undefined,
  withCredentials: true,
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  if (config.idempotencyKey) config.headers.set('Idempotency-Key', config.idempotencyKey);
  return config;
});

let refreshPromise: Promise<string> | null = null;

/**
 * Single-flight refresh: concurrent 401s share one /auth/refresh call.
 * On failure the session and cache are cleared and the user is redirected.
 */
function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = http
      .post<AuthResponse>('/auth/refresh')
      .then((res) => {
        useAuthStore.getState().setSession(res.data.accessToken, res.data.user);
        return res.data.accessToken;
      })
      .catch((error: unknown) => {
        useAuthStore.getState().clearSession();
        queryClient.clear();
        authExpiredHandler();
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

http.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const axiosError = error as AxiosError<ApiError>;
    const original = axiosError.config as RetryableConfig | undefined;
    const status = axiosError.response?.status;

    if (!axiosError.response || !original || status !== 401 || original._retry || isAuthEndpoint(original.url)) {
      throw toApiError(error);
    }
    original._retry = true;

    try {
      const token = await refreshAccessToken();
      original.headers.set('Authorization', `Bearer ${token}`);
      return await http.request(original);
    } catch (refreshError: unknown) {
      throw toApiError(refreshError);
    }
  },
);

/** Type guard for values that already look like an ApiError. */
function isApiError(value: unknown): value is ApiError {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { code?: unknown; message?: unknown };
  return typeof candidate.code === 'string' && typeof candidate.message === 'string';
}

function parseRetryAfterMs(headers: unknown): number | undefined {
  if (typeof headers !== 'object' || headers === null) return undefined;
  const raw =
    typeof (headers as { get?: unknown }).get === 'function'
      ? (headers as { get: (name: string) => unknown }).get('retry-after')
      : (headers as Record<string, unknown>)['retry-after'];
  const seconds = typeof raw === 'string' ? Number(raw) : typeof raw === 'number' ? raw : NaN;
  if (!Number.isFinite(seconds) || seconds < 0) return undefined;
  return Math.round(seconds * 1000);
}

/** Fallback message when the server sent no usable message. */
function fallbackMessageForStatus(status: number | undefined, offline: boolean): string {
  if (offline || status === undefined) return 'You appear to be offline. Check your connection and try again.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return 'Something went wrong on our end. Please try again later.';
  return 'Something went wrong. Please try again.';
}

/** Normalize any thrown value into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError<ApiError>(error)) {
    const status = error.response?.status;
    const retryAfterMs = parseRetryAfterMs(error.response?.headers);
    const data = error.response?.data;
    if (data && typeof data.message === 'string') {
      return {
        code: typeof data.code === 'string' && data.code !== '' ? data.code : 'REQUEST_FAILED',
        message: data.message,
        ...(data.fieldErrors ? { fieldErrors: data.fieldErrors } : {}),
        ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
      };
    }
    const offline = error.code === 'ERR_NETWORK' || (typeof navigator !== 'undefined' && !navigator.onLine);
    if (!error.response || error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
      return {
        code: offline && typeof navigator !== 'undefined' && !navigator.onLine ? 'OFFLINE' : 'NETWORK_ERROR',
        message: fallbackMessageForStatus(status, offline),
        ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
      };
    }
    return {
      code: 'REQUEST_FAILED',
      message: fallbackMessageForStatus(status, false),
      ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
    };
  }
  if (isApiError(error)) {
    return {
      code: error.code === '' ? 'REQUEST_FAILED' : error.code,
      message: error.message,
      ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
    };
  }
  if (error instanceof Error && error.message !== '') return { code: 'UNKNOWN', message: error.message };
  return { code: 'UNKNOWN', message: 'Something went wrong. Please try again.' };
}

/** Human-readable message for any thrown value. */
export function getErrorMessage(error: unknown): string {
  return toApiError(error).message;
}
