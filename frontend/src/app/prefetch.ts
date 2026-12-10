import { queryClient } from './queryClient';
import { getTransactions } from '@/lib/api/transactions';
import { getWallet } from '@/lib/api/wallet';

/**
 * Prefetch a route's chunk (and key data) on nav hover/focus so taps feel
 * instant. Safe to call repeatedly — dynamic imports and React Query both
 * deduplicate in-flight work.
 */
const routeImporters: Record<string, () => Promise<unknown>> = {
  '/dashboard': () => import('@/features/wallet/pages/DashboardPage'),
  '/send': () => import('@/features/transfers/pages/SendMoneyPage'),
  '/fund': () => import('@/features/wallet/pages/FundWalletPage'),
  '/transactions': () => import('@/features/transactions/pages/TransactionsPage'),
  '/settings': () => import('@/features/settings/pages/SettingsPage'),
  '/admin': () => import('@/features/admin/pages/AdminOverviewPage'),
  '/admin/users': () => import('@/features/admin/pages/AdminUsersPage'),
  '/admin/transactions': () => import('@/features/admin/pages/AdminTransactionsPage'),
};

export function prefetchRoute(path: string): void {
  const load = routeImporters[path];
  if (load) void load().catch(() => undefined);

  // Prime the caches every authenticated page needs first.
  if (path.startsWith('/dashboard') || path.startsWith('/transactions') || path.startsWith('/send') || path.startsWith('/fund')) {
    void queryClient.prefetchQuery({ queryKey: ['wallet'], queryFn: getWallet, staleTime: 10_000 }).catch(() => undefined);
  }
  if (path.startsWith('/transactions')) {
    // Must match the exact key shape built in TransactionsPage (including
    // the undefined filter fields) or the prefetch will miss the cache.
    void queryClient
      .prefetchQuery({
        queryKey: ['transactions', { type: undefined, status: undefined, from: undefined, to: undefined, search: undefined, page: 1, pageSize: 10 }],
        queryFn: () => getTransactions({ page: 1, pageSize: 10 }),
        staleTime: 10_000,
      })
      .catch(() => undefined);
  }
}
