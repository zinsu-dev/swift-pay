import { useMutation, useQuery, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { queryClient } from '@/app/queryClient';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { createTransfer, lookupRecipient } from '@/lib/api/transfers';
import type { ApiError } from '@/types';
import type { Recipient, TransferRequest, TransferResult } from '@/types';

/** Recipient search — gated on ≥3 chars, debounced 300ms. */
export function useRecipientSearch(query: string): UseQueryResult<Recipient[]> {
  const debounced = useDebouncedValue(query, 300);
  const trimmed = debounced.trim();
  return useQuery({
    queryKey: ['recipients', trimmed],
    queryFn: () => lookupRecipient(trimmed),
    enabled: trimmed.length >= 3,
    staleTime: 30_000,
  });
}

export interface CreateTransferVars {
  payload: TransferRequest;
  idempotencyKey: string;
}

/**
 * Transfer mutation. Never auto-retries (retry: 0) — retries are always
 * user-initiated with the SAME idempotency key. No optimistic updates:
 * balances invalidate on success only.
 */
export function useCreateTransfer(): UseMutationResult<TransferResult, ApiError, CreateTransferVars> {
  return useMutation<TransferResult, ApiError, CreateTransferVars>({
    mutationFn: ({ payload, idempotencyKey }) => createTransfer(payload, idempotencyKey),
    retry: 0,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['spending'] });
    },
  });
}
