import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Button,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  SearchField,
  Select,
  StatusBadge,
  useToast,
  type DataColumn,
} from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDateShort, formatDateTime } from '@/lib/date';
import { formatNaira } from '@/lib/money';
import { useAdminTransactions, useFlagTransaction, useUnflagTransaction } from '../hooks';
import { AdminSubNav } from '../components/AdminSubNav';
import { FlagDialog } from '../components/FlagDialog';
import { getTransactionMeta } from '@/features/transactions/transactionMeta';
import type { AdminTransaction, AdminTransactionStatusFilter, AdminTransactionTypeFilter, TransactionStatus } from '@/types';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'success', label: 'Success' },
  { value: 'failed', label: 'Failed' },
];

const TYPE_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'fund', label: 'Funding' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'withdrawal', label: 'Withdrawal' },
];

function statusTone(status: TransactionStatus): 'success' | 'pending' | 'failed' {
  if (status === 'success') return 'success';
  if (status === 'pending') return 'pending';
  return 'failed';
}

interface AdminTxnFilters {
  status: AdminTransactionStatusFilter;
  type: AdminTransactionTypeFilter;
  flagged: boolean;
  from: string;
  to: string;
  search: string;
  page: number;
}

/** Admin transactions: same filter UX as user transactions, plus user + flag columns. */
export function AdminTransactionsPage(): React.JSX.Element {
  useDocumentTitle('Admin transactions');
  const { success, error: toastError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const flag = useFlagTransaction();
  const unflag = useUnflagTransaction();

  const filters: AdminTxnFilters = useMemo(() => {
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    return {
      status: status === 'pending' || status === 'success' || status === 'failed' ? status : 'all',
      type: type === 'fund' || type === 'transfer' || type === 'withdrawal' ? type : 'all',
      flagged: searchParams.get('flagged') === 'true',
      from: searchParams.get('from') ?? '',
      to: searchParams.get('to') ?? '',
      search: searchParams.get('search') ?? '',
      page: Math.max(1, Number(searchParams.get('page') ?? '1') || 1),
    };
  }, [searchParams]);

  const [searchInput, setSearchInput] = useState(filters.search);
  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  useEffect(() => {
    if (debouncedSearch === filters.search) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debouncedSearch) next.set('search', debouncedSearch);
        else next.delete('search');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const update = (patch: Partial<Omit<AdminTxnFilters, 'page'>> & { page?: number }): void => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        const apply = (key: string, allValue: string, value: string | boolean | undefined): void => {
          if (value === undefined) return;
          if (value === allValue || value === '' || value === false) next.delete(key);
          else next.set(key, String(value));
        };
        apply('status', 'all', patch.status);
        apply('type', 'all', patch.type);
        if (patch.flagged !== undefined) {
          if (patch.flagged) next.set('flagged', 'true');
          else next.delete('flagged');
        }
        apply('from', '', patch.from);
        apply('to', '', patch.to);
        if (patch.page !== undefined) {
          if (patch.page <= 1) next.delete('page');
          else next.set('page', String(patch.page));
        } else {
          next.delete('page');
        }
        return next;
      },
      { replace: true },
    );
  };

  const txns = useAdminTransactions({ ...filters, pageSize: PAGE_SIZE });
  const items = txns.data?.items ?? [];
  const total = txns.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(filters.page, pageCount);
  const activeCount =
    (filters.status !== 'all' ? 1 : 0) +
    (filters.type !== 'all' ? 1 : 0) +
    (filters.flagged ? 1 : 0) +
    (filters.from !== '' ? 1 : 0) +
    (filters.to !== '' ? 1 : 0) +
    (filters.search !== '' ? 1 : 0);

  const [detailTxn, setDetailTxn] = useState<AdminTransaction | null>(null);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagServerError, setFlagServerError] = useState<string | null>(null);

  const columns: Array<DataColumn<AdminTransaction>> = useMemo(
    () => [
      {
        key: 'date',
        header: 'Date',
        sortable: true,
        sortValue: (t) => t.createdAt,
        hideOnMobile: true,
        render: (t) => <span className="whitespace-nowrap">{formatDateShort(t.createdAt)}</span>,
      },
      {
        key: 'user',
        header: 'User',
        sortable: true,
        sortValue: (t) => t.userName.toLowerCase(),
        render: (t) => <span className="font-semibold">{t.userName}</span>,
      },
      {
        key: 'description',
        header: 'Description',
        render: (t) => (
          <span>
            <span className="block font-semibold">{t.counterpartyName ?? t.narration ?? t.reference}</span>
            <span className="block font-mono text-xs text-text-muted">{t.reference}</span>
          </span>
        ),
      },
      {
        key: 'type',
        header: 'Type',
        hideOnMobile: true,
        render: (t) => getTransactionMeta(t.type, t.direction).label,
      },
      {
        key: 'status',
        header: 'Status',
        render: (t) => <StatusBadge status={statusTone(t.status)} label={t.status === 'success' ? 'Success' : t.status === 'pending' ? 'Pending' : 'Failed'} />,
      },
      {
        key: 'flag',
        header: 'Flag',
        render: (t) => (t.flagged ? <StatusBadge status="failed" label="Flagged" /> : <span className="text-text-muted">—</span>),
      },
      {
        key: 'amount',
        header: 'Amount',
        sortable: true,
        sortValue: (t) => t.amount,
        render: (t) => (
          <span className={`money font-bold whitespace-nowrap ${t.direction === 'credit' ? 'text-success' : 'text-text'}`}>
            {t.direction === 'credit' ? '+' : '−'}{formatNaira(t.amount)}
          </span>
        ),
      },
    ],
    [],
  );

  const handleFlagConfirm = (reason: string): void => {
    if (!detailTxn) return;
    setFlagServerError(null);
    flag.mutate(
      { id: detailTxn.id, reason },
      {
        onSuccess: (updated) => {
          setFlagOpen(false);
          setDetailTxn(updated);
          success({ title: 'Transaction flagged', description: `${updated.reference} is under review.` });
        },
        onError: (apiError) => setFlagServerError(apiError.message),
      },
    );
  };

  const handleUnflag = (txn: AdminTransaction): void => {
    unflag.mutate(txn.id, {
      onSuccess: (updated) => {
        setDetailTxn(updated);
        success({ title: 'Flag cleared', description: `${updated.reference} is no longer flagged.` });
      },
      onError: (apiError) => toastError({ title: 'Could not clear flag', description: apiError.message }),
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Transactions" description="Review the platform-wide ledger. Tap a row for detail." />
      <AdminSubNav />

      <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchField label="Search" value={searchInput} onChange={setSearchInput} placeholder="User, reference…" />
        <Select label="Status" value={filters.status} onValueChange={(value) => update({ status: value as AdminTransactionStatusFilter })} options={STATUS_OPTIONS} placeholder="All statuses" />
        <Select label="Type" value={filters.type} onValueChange={(value) => update({ type: value as AdminTransactionTypeFilter })} options={TYPE_OPTIONS} placeholder="All types" />
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => update({ flagged: !filters.flagged })}
            aria-pressed={filters.flagged}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold transition-colors ${filters.flagged ? 'border-brand bg-brand-soft text-brand' : 'border-border text-text-secondary hover:bg-brand-soft/60'}`}
          >
            <span aria-hidden className={`size-2.5 rounded-full ${filters.flagged ? 'bg-brand' : 'bg-border'}`} />
            Flagged only
          </button>
          {(filters.status !== 'all' || filters.type !== 'all' || filters.flagged || filters.search !== '') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput('');
                update({ status: 'all', type: 'all', flagged: false, from: '', to: '', search: '', page: 1 });
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {txns.isPending && !txns.data && (
        <div role="status" aria-label="Loading transactions" className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      )}
      {txns.isError && (
        <ErrorState title="Couldn't load transactions" hint="Check your connection and try again." onRetry={() => txns.refetch()} />
      )}
      {txns.data && items.length === 0 && (
        <EmptyState
          title="No transactions found"
          hint="Try a different search or filter."
          actionLabel={activeCount > 0 ? 'Clear filters' : undefined}
          onAction={activeCount > 0 ? () => update({ status: 'all', type: 'all', flagged: false, from: '', to: '', search: '', page: 1 }) : undefined}
        />
      )}
      {txns.data && items.length > 0 && (
        <DataTable
          columns={columns}
          rows={items}
          getRowId={(t) => t.id}
          fetching={txns.isFetching && !txns.isPending}
          onRowClick={setDetailTxn}
          emptyTitle="No transactions found"
          pagination={{
            page: safePage - 1,
            pageCount,
            onPageChange: (zeroBased) => update({ page: zeroBased + 1 }),
            totalLabel: `Showing ${total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, total)} of ${total}`,
          }}
        />
      )}

      <Drawer open={detailTxn !== null} onOpenChange={(open) => { if (!open) setDetailTxn(null); }} title={detailTxn ? detailTxn.reference : 'Transaction'}>
        {detailTxn && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={statusTone(detailTxn.status)} label={detailTxn.status === 'success' ? 'Success' : detailTxn.status === 'pending' ? 'Pending' : 'Failed'} />
              {detailTxn.flagged ? <StatusBadge status="failed" label="Flagged" /> : <StatusBadge status="success" label="Not flagged" />}
              <span className="text-sm text-text-secondary">{getTransactionMeta(detailTxn.type, detailTxn.direction).label}</span>
            </div>
            <p className={`money text-3xl font-extrabold ${detailTxn.direction === 'credit' ? 'text-success' : 'text-text'}`}>
              {detailTxn.direction === 'credit' ? '+' : '−'}{formatNaira(detailTxn.amount)}
            </p>
            <dl className="space-y-1 rounded-xl border border-border bg-surface px-4 py-2 text-sm">
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-text-muted">User</dt>
                <dd className="text-right font-medium text-text">
                  <Link to={`/admin/users/${detailTxn.userId}`} className="font-semibold text-brand hover:underline">
                    {detailTxn.userName}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-text-muted">Counterparty</dt>
                <dd className="text-right font-medium text-text">{detailTxn.counterpartyName ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-text-muted">Date &amp; time</dt>
                <dd className="text-right font-medium text-text">{formatDateTime(detailTxn.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-4 py-1">
                <dt className="text-text-muted">Fee</dt>
                <dd className="money text-right font-medium text-text">{formatNaira(detailTxn.fee)}</dd>
              </div>
              {detailTxn.narration && (
                <div className="flex justify-between gap-4 py-1">
                  <dt className="text-text-muted">Narration</dt>
                  <dd className="text-right font-medium text-text">{detailTxn.narration}</dd>
                </div>
              )}
            </dl>
            {detailTxn.flagged && (
              <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-text">
                Flagged{detailTxn.flaggedBy ? ` by ${detailTxn.flaggedBy}` : ''}
                {detailTxn.flaggedAt ? ` on ${formatDateShort(detailTxn.flaggedAt)}` : ''}.
                {detailTxn.flagReason ? ` Reason: ${detailTxn.flagReason}` : ''}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              {detailTxn.flagged ? (
                <Button variant="secondary" loading={unflag.isPending} onClick={() => handleUnflag(detailTxn)} className="col-span-2">
                  Clear flag
                </Button>
              ) : (
                <Button
                  variant="danger"
                  className="col-span-2"
                  onClick={() => {
                    setFlagServerError(null);
                    setFlagOpen(true);
                  }}
                >
                  Flag transaction
                </Button>
              )}
            </div>
          </div>
        )}
      </Drawer>
      <FlagDialog
        open={flagOpen}
        onOpenChange={setFlagOpen}
        transaction={detailTxn}
        submitting={flag.isPending}
        serverError={flagServerError}
        onConfirm={handleFlagConfirm}
      />
    </div>
  );
}
