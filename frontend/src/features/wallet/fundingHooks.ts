import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { queryClient } from '@/app/queryClient';
import { getFundingStatus, initializeFunding } from '@/lib/api/funding';
import { isAllowedCheckoutUrl } from '@/lib/config';
import { useToast } from '@/components/ui';
import type { ApiError, FundInitRequest, FundInitResponse, Transaction } from '@/types';
import { savePendingFundingRef } from './fundingReference';

/** Poll every ~2.5s while the funding is still settling. */
export const FUNDING_POLL_INTERVAL_MS = 2_500;

/** Stop polling after 30s and show the "still processing" state. */
export const FUNDING_POLL_TIMEOUT_MS = 30_000;

/** 404s in this window are treated as "not visible yet", not as not-found. */
export const FUNDING_NOT_FOUND_GRACE_ATTEMPTS = 3;

/**
 * Pure polling rule — unit-testable without timers or network.
 * Keeps polling only while the backend still reports "pending" and the
 * 30s window has not elapsed.
 */
export function shouldContinueFundingPoll(status: Transaction['status'] | undefined, startedAtMs: number, nowMs: number): boolean {
  if (status !== 'pending') return false;
  return nowMs - startedAtMs < FUNDING_POLL_TIMEOUT_MS;
}

export interface InitializeFundingVars {
  payload: FundInitRequest;
  idempotencyKey: string;
}

/**
 * Funding init mutation. Never auto-retries (retry: 0) — a retry would
 * risk a second Paystack charge window; retries are user-initiated with
 * the same key. On success the authorization URL is validated against the
 * allowlist BEFORE redirecting; anything else is blocked with an error.
 * The reference alone is stashed in sessionStorage for callback recovery.
 */
export function useInitializeFunding(): UseMutationResult<FundInitResponse, ApiError, InitializeFundingVars> {
  const { error } = useToast();
  return useMutation<FundInitResponse, ApiError, InitializeFundingVars>({
    mutationFn: ({ payload, idempotencyKey }) => initializeFunding(payload, idempotencyKey),
    retry: 0,
    onSuccess: (data) => {
      if (!isAllowedCheckoutUrl(data.authorizationUrl)) {
        error({
          title: 'Redirect blocked',
          description: 'The payment link failed a security check. Please try again.',
        });
        return;
      }
      savePendingFundingRef(data.reference);
      window.location.assign(data.authorizationUrl);
    },
  });
}

export interface FundingStatus {
  query: UseQueryResult<Transaction>;
  /** True once the 30s window elapsed with the status still pending. */
  timedOut: boolean;
  /** Number of fetch attempts so far (drives the elapsed hint). */
  attempts: number;
  /** Reset the window and fetch again (the "Check again" button). */
  restart: () => void;
}

/** Poll the backend-reported funding status. Stops on final status or timeout. */
export function useFundingStatus(reference: string | null): FundingStatus {
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const attemptsRef = useRef(0);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    attemptsRef.current = 0;
    setAttempts(0);
    setTimedOut(false);
    setStartedAt(Date.now());
  }, [reference]);

  const query = useQuery({
    queryKey: ['funding', reference],
    queryFn: async () => {
      attemptsRef.current += 1;
      setAttempts(attemptsRef.current);
      try {
        return await getFundingStatus(reference as string);
      } catch (error: unknown) {
        // Right after the Paystack redirect the record may not be visible
        // yet: treat early 404s as "still pending", then as not-found.
        // getTransaction throws the raw axios error here, so read the body.
        const bodyCode =
          typeof error === 'object' && error !== null && 'response' in error
            ? ((error as { response?: { data?: { code?: unknown } } }).response?.data?.code ?? (error as { code?: unknown }).code)
            : (error as { code?: unknown })?.code;
        if (bodyCode === 'NOT_FOUND' && attemptsRef.current <= FUNDING_NOT_FOUND_GRACE_ATTEMPTS) {
          const now = new Date().toISOString();
          const pending: Transaction = {
            id: `pending-${reference}`,
            reference: reference as string,
            type: 'fund',
            direction: 'credit',
            status: 'pending',
            amount: 0,
            fee: 0,
            counterpartyName: 'Paystack',
            narration: 'Wallet funding',
            createdAt: now,
          };
          return pending;
        }
        throw error;
      }
    },
    enabled: reference !== null && reference !== '',
    staleTime: 0,
    retry: 0,
    refetchInterval: (currentQuery) => {
      const data = currentQuery.state.data as Transaction | undefined;
      if (currentQuery.state.status === 'error') return false;
      return shouldContinueFundingPoll(data?.status, startedAt, Date.now()) ? FUNDING_POLL_INTERVAL_MS : false;
    },
  });

  useEffect(() => {
    if (query.data?.status !== 'pending') return;
    if (Date.now() - startedAt >= FUNDING_POLL_TIMEOUT_MS) {
      setTimedOut(true);
      return;
    }
    const timer = setInterval(() => {
      if (Date.now() - startedAt >= FUNDING_POLL_TIMEOUT_MS) setTimedOut(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [query.data?.status, startedAt]);

  useEffect(() => {
    if (query.data && query.data.status !== 'pending') {
      void queryClient.invalidateQueries({ queryKey: ['wallet'] });
      void queryClient.invalidateQueries({ queryKey: ['transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['spending'] });
    }
  }, [query.data]);

  const restart = (): void => {
    attemptsRef.current = 0;
    setAttempts(0);
    setTimedOut(false);
    setStartedAt(Date.now());
    void query.refetch();
  };

  return { query, timedOut, attempts, restart };
}
