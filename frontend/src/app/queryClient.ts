import { QueryClient } from '@tanstack/react-query';

/**
 * Shared query client (module singleton so non-component code such as the
 * HTTP interceptor can clear the cache on auth expiry).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: 1,
    },
  },
});
