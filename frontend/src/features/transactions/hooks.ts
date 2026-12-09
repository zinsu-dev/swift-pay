import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getTransaction, getTransactions, type TransactionQuery } from '@/lib/api/transactions';
import type { Paginated, Transaction } from '@/types';

/**
 * Filtered transaction list. keepPreviousData holds the old page on the
 * screen while the next page loads (no skeleton flash).
 */
export function useTransactions(filters: TransactionQuery): UseQueryResult<Paginated<Transaction>> {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => getTransactions(filters),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}

export interface UseTransactionOptions {
  enabled?: boolean;
  /** Poll while the status is still pending (drawer use-case). */
  pollWhilePending?: boolean;
}

/** Single transaction by id or reference. */
export function useTransaction(id: string | undefined, options: UseTransactionOptions = {}): UseQueryResult<Transaction> {
  const { enabled = true, pollWhilePending = false } = options;
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: () => getTransaction(id as string),
    enabled: enabled && id !== undefined && id !== '',
    refetchInterval: pollWhilePending
      ? (query) => {
          const data = query.state.data as Transaction | undefined;
          return data?.status === 'pending' ? 5000 : false;
        }
      : false,
  });
}
