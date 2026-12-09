import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getRecentTransactions, getSpendingSummary, getWallet } from '@/lib/api/wallet';
import type { SpendingPoint, SpendingRange, Transaction, Wallet } from '@/types';

/** Wallet balance. Cached 10s, refetches when the tab regains focus. */
export function useWallet(): UseQueryResult<Wallet> {
  return useQuery({
    queryKey: ['wallet'],
    queryFn: getWallet,
    staleTime: 10_000,
    refetchOnWindowFocus: true,
  });
}

/** Newest transactions for the dashboard list. */
export function useRecentTransactions(limit = 5): UseQueryResult<Transaction[]> {
  return useQuery({
    queryKey: ['transactions', { recent: true }],
    queryFn: () => getRecentTransactions(limit),
    staleTime: 10_000,
    refetchOnWindowFocus: true,
  });
}

/** Per-day credit/debit buckets for the spending chart. */
export function useSpendingSummary(range: SpendingRange): UseQueryResult<SpendingPoint[]> {
  return useQuery({
    queryKey: ['spending', range],
    queryFn: () => getSpendingSummary(range),
    staleTime: 10_000,
    refetchOnWindowFocus: true,
  });
}
