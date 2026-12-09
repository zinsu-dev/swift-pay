import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import type { TransactionStatus, TransactionType } from '@/types';

export type TypeFilter = TransactionType | 'all';
export type StatusFilter = TransactionStatus | 'all';

export interface TransactionFilterParams {
  type: TypeFilter;
  status: StatusFilter;
  /** yyyy-mm-dd or ''. */
  from: string;
  /** yyyy-mm-dd or ''. */
  to: string;
  search: string;
  page: number;
}

export interface FilterDraft extends Omit<TransactionFilterParams, 'page'> {}

export const DEFAULT_FILTERS: TransactionFilterParams = {
  type: 'all',
  status: 'all',
  from: '',
  to: '',
  search: '',
  page: 1,
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const filtersSchema = z.object({
  type: z.enum(['fund', 'transfer', 'withdrawal']).optional().catch(undefined),
  status: z.enum(['pending', 'success', 'failed']).optional().catch(undefined),
  from: z
    .string()
    .regex(DATE_RE)
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid date')
    .optional()
    .catch(undefined),
  to: z
    .string()
    .regex(DATE_RE)
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid date')
    .optional()
    .catch(undefined),
  search: z.string().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});

/**
 * Parse a query string into validated filter params. Each invalid field
 * falls back to its default without discarding the valid ones, so
 * ?page=abc&type=xyz keeps working instead of crashing.
 */
export function parseTransactionFilters(search: string): TransactionFilterParams {
  const params = new URLSearchParams(search);
  const parsed = filtersSchema.safeParse({
    type: params.get('type') ?? undefined,
    status: params.get('status') ?? undefined,
    from: params.get('from') ?? undefined,
    to: params.get('to') ?? undefined,
    search: params.get('search') ?? undefined,
    page: params.get('page') ?? undefined,
  });
  const v = parsed.success ? parsed.data : {};
  return {
    type: v.type ?? 'all',
    status: v.status ?? 'all',
    from: v.from ?? '',
    to: v.to ?? '',
    search: v.search ?? '',
    page: v.page ?? 1,
  };
}

/** Count active (non-default) filters for the badge. Excludes page. */
export function countActiveFilters(filters: TransactionFilterParams): number {
  let count = 0;
  if (filters.type !== 'all') count += 1;
  if (filters.status !== 'all') count += 1;
  if (filters.from !== '') count += 1;
  if (filters.to !== '') count += 1;
  if (filters.search !== '') count += 1;
  return count;
}

/**
 * Filter state that lives in the URL: shareable, survives refresh and
 * back/forward. Any filter change resets page to 1.
 */
export function useTransactionFilters(): {
  filters: TransactionFilterParams;
  update: (patch: Partial<FilterDraft>) => void;
  setPage: (page: number) => void;
  clearAll: () => void;
  isActive: boolean;
  activeCount: number;
} {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseTransactionFilters(searchParams.toString()), [searchParams]);

  const update = (patch: Partial<FilterDraft>): void => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (patch.type !== undefined) {
        if (patch.type === 'all') next.delete('type');
        else next.set('type', patch.type);
      }
      if (patch.status !== undefined) {
        if (patch.status === 'all') next.delete('status');
        else next.set('status', patch.status);
      }
      if (patch.from !== undefined) {
        if (patch.from === '') next.delete('from');
        else next.set('from', patch.from);
      }
      if (patch.to !== undefined) {
        if (patch.to === '') next.delete('to');
        else next.set('to', patch.to);
      }
      if (patch.search !== undefined) {
        if (patch.search === '') next.delete('search');
        else next.set('search', patch.search);
      }
      next.delete('page');
      return next;
    });
  };

  const setPage = (page: number): void => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (page <= 1) next.delete('page');
      else next.set('page', String(page));
      return next;
    });
  };

  const clearAll = (): void => {
    setSearchParams(new URLSearchParams());
  };

  const activeCount = countActiveFilters(filters);
  return { filters, update, setPage, clearAll, isActive: activeCount > 0, activeCount };
}
