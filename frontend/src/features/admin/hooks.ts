import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { queryClient } from '@/app/queryClient';
import {
  flagTransaction,
  freezeUser,
  getAdminStats,
  getAdminTransactions,
  getAdminUser,
  getAdminUsers,
  unflagTransaction,
  unfreezeUser,
} from '@/lib/api/admin';
import type { ApiError, Paginated } from '@/types';
import type { AdminStats, AdminTransaction, AdminTransactionQuery, AdminUser, AdminUserDetail, AdminUserQuery } from '@/types';

/** Platform headline numbers. */
export function useAdminStats(): UseQueryResult<AdminStats> {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: getAdminStats,
    staleTime: 10_000,
  });
}

/** Filtered, paginated user directory. */
export function useAdminUsers(filters: AdminUserQuery): UseQueryResult<Paginated<AdminUser>> {
  return useQuery({
    queryKey: ['admin', 'users', filters],
    queryFn: () => getAdminUsers(filters),
    placeholderData: (previous) => previous,
    staleTime: 10_000,
  });
}

/** Single user profile plus recent transactions. */
export function useAdminUser(id: string | undefined): UseQueryResult<AdminUserDetail> {
  return useQuery({
    queryKey: ['admin', 'user', id],
    queryFn: () => getAdminUser(id as string),
    enabled: id !== undefined && id !== '',
    staleTime: 10_000,
  });
}

/** Filtered, paginated platform-wide ledger. */
export function useAdminTransactions(filters: AdminTransactionQuery): UseQueryResult<Paginated<AdminTransaction>> {
  return useQuery({
    queryKey: ['admin', 'transactions', filters],
    queryFn: () => getAdminTransactions(filters),
    placeholderData: (previous) => previous,
    staleTime: 10_000,
  });
}

function invalidateAdmin(): void {
  void queryClient.invalidateQueries({ queryKey: ['admin'] });
  void queryClient.invalidateQueries({ queryKey: ['transactions'] });
  void queryClient.invalidateQueries({ queryKey: ['wallet'] });
}

export interface FreezeUserVars {
  id: string;
  reason: string;
}

/**
 * Freeze a user. Never optimistic — waits for the server, then
 * refreshes admin data (and the wallet/transactions caches).
 */
export function useFreezeUser(): UseMutationResult<AdminUser, ApiError, FreezeUserVars> {
  return useMutation<AdminUser, ApiError, FreezeUserVars>({
    mutationFn: ({ id, reason }) => freezeUser(id, reason),
    retry: 0,
    onSuccess: () => invalidateAdmin(),
  });
}

/** Unfreeze a user. Never optimistic. */
export function useUnfreezeUser(): UseMutationResult<AdminUser, ApiError, string> {
  return useMutation<AdminUser, ApiError, string>({
    mutationFn: (id) => unfreezeUser(id),
    retry: 0,
    onSuccess: () => invalidateAdmin(),
  });
}

export interface FlagTransactionVars {
  id: string;
  reason: string;
}

/** Flag a transaction. Never optimistic. */
export function useFlagTransaction(): UseMutationResult<AdminTransaction, ApiError, FlagTransactionVars> {
  return useMutation<AdminTransaction, ApiError, FlagTransactionVars>({
    mutationFn: ({ id, reason }) => flagTransaction(id, reason),
    retry: 0,
    onSuccess: () => invalidateAdmin(),
  });
}

/** Clear a transaction flag. Never optimistic. */
export function useUnflagTransaction(): UseMutationResult<AdminTransaction, ApiError, string> {
  return useMutation<AdminTransaction, ApiError, string>({
    mutationFn: (id) => unflagTransaction(id),
    retry: 0,
    onSuccess: () => invalidateAdmin(),
  });
}
