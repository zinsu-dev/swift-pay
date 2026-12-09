import { useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import {
  Button,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
  StatusBadge,
  TransactionRow,
  type DataColumn,
} from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDateShort } from '@/lib/date';
import { formatNaira } from '@/lib/money';
import { useTransactions } from '../hooks';
import { getTransactionMeta } from '../transactionMeta';
import { TransactionFilterFields } from '../components/TransactionFilters';
import { TransactionsEmptyState } from '../components/TransactionsEmptyState';
import { countActiveFilters, useTransactionFilters, type FilterDraft } from '../useTransactionFilters';
import type { Transaction } from '@/types';

const PAGE_SIZE = 10;

function toRowProps(txn: Transaction): { title: string; date: string; amountKobo: number; type: 'credit' | 'debit'; category: string } {
  return {
    title: txn.counterpartyName ?? txn.narration ?? txn.reference,
    date: formatDateShort(txn.createdAt),
    amountKobo: txn.amount,
    type: txn.direction,
    category: getTransactionMeta(txn.type, txn.direction).label,
  };
}

const COLUMNS: Array<DataColumn<Transaction>> = [
  {
    key: 'date',
    header: 'Date',
    sortable: true,
    sortValue: (txn) => txn.createdAt,
    hideOnMobile: true,
    render: (txn) => <span className="whitespace-nowrap">{formatDateShort(txn.createdAt)}</span>,
  },
  {
    key: 'description',
    header: 'Description',
    render: (txn) => (
      <span>
        <span className="block font-semibold">{txn.counterpartyName ?? txn.narration ?? txn.reference}</span>
        <span className="block text-xs text-text-muted">{getTransactionMeta(txn.type, txn.direction).label}</span>
      </span>
    ),
  },
  { key: 'reference', header: 'Reference', hideOnMobile: true, render: (txn) => txn.reference },
  { key: 'type', header: 'Type', hideOnMobile: true, render: (txn) => getTransactionMeta(txn.type, txn.direction).label },
  {
    key: 'status',
    header: 'Status',
    hideOnMobile: true,
    render: (txn) => <StatusBadge status={txn.status} />,
  },
  {
    key: 'amount',
    header: 'Amount',
    sortable: true,
    sortValue: (txn) => txn.amount,
    render: (txn) => {
      const meta = getTransactionMeta(txn.type, txn.direction);
      return (
        <span className={`money font-bold whitespace-nowrap ${txn.direction === 'credit' ? 'text-success' : 'text-text'}`}>
          {meta.sign}
          {formatNaira(txn.amount)}
        </span>
      );
    },
  },
];

/** Transactions list: URL-driven filters, server pagination, drawer detail. */
export function TransactionsPage(): React.JSX.Element {
  const { filters, update, setPage, clearAll, isActive, activeCount } = useTransactionFilters();
  const location = useLocation();
  const navigate = useNavigate();
  const detailOpen = useMatch('/transactions/:id') !== null;

  const [searchInput, setSearchInput] = useState(filters.search);
  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  useEffect(() => {
    if (debouncedSearch !== filters.search) update({ search: debouncedSearch });
    // update/search intentionally keyed on the debounced value only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<FilterDraft | null>(null);
  const openFilters = (): void => {
    setDraft({ type: filters.type, status: filters.status, from: filters.from, to: filters.to, search: filters.search });
    setFiltersOpen(true);
  };

  const query = useMemo(
    () => ({
      type: filters.type === 'all' ? undefined : filters.type,
      status: filters.status === 'all' ? undefined : filters.status,
      from: filters.from === '' ? undefined : filters.from,
      to: filters.to === '' ? undefined : filters.to,
      search: filters.search === '' ? undefined : filters.search,
      page: filters.page,
      pageSize: PAGE_SIZE,
    }),
    [filters],
  );
  const txns = useTransactions(query);

  const openDetail = (id: string): void => {
    navigate({ pathname: id, search: location.search });
  };

  const items = txns.data?.items ?? [];
  const total = txns.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(filters.page, pageCount);
  const start = total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const end = Math.min(safePage * PAGE_SIZE, total);
  const fetching = txns.isFetching && !txns.isPending;

  return (
    <div className={detailOpen ? 'space-y-4 print:hidden' : 'space-y-4'}>
      <PageHeader title="Transactions" description="Search, filter, and tap any row for the full receipt." />

      {/* Desktop filter bar */}
      <div className="hidden rounded-xl border border-border bg-surface p-4 md:block">
        <TransactionFilterFields
          values={filters}
          onChange={update}
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
        />
        {isActive && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="mt-2">
            Clear filters
          </Button>
        )}
      </div>

      {/* Mobile filter button */}
      <div className="md:hidden">
        <Button variant="secondary" onClick={openFilters} aria-haspopup="dialog" className="w-full">
          <SlidersHorizontal aria-hidden size={18} />
          Filters
          {activeCount > 0 && (
            <span aria-label={`${activeCount} filters active`} className="flex min-h-[24px] min-w-[24px] items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-brand-foreground">
              {activeCount}
            </span>
          )}
        </Button>
      </div>

      {txns.isPending && (
        <div role="status" aria-label="Loading transactions" className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="line" className="h-14" />
          ))}
        </div>
      )}

      {txns.isError && !txns.isPending && (
        <ErrorState title="Couldn't load transactions" hint="Check your connection and try again." onRetry={() => txns.refetch()} />
      )}

      {txns.data && items.length === 0 && (
        <TransactionsEmptyState filtered={isActive} onClearFilters={clearAll} />
      )}

      {txns.data && items.length > 0 && (
        <>
          {/* Desktop table */}
          <div className="hidden md:block">
            <DataTable
              columns={COLUMNS}
              rows={items}
              getRowId={(txn) => txn.reference}
              onRowClick={(txn) => openDetail(txn.id)}
              fetching={fetching}
              pagination={{
                page: safePage - 1,
                pageCount,
                onPageChange: (zeroBased) => setPage(zeroBased + 1),
                totalLabel: `Showing ${start}–${end} of ${total}`,
              }}
            />
          </div>

          {/* Mobile TransactionRow cards */}
          <div className="space-y-1 md:hidden">
            {fetching && (
              <p role="status" className="px-1 text-xs font-medium text-text-secondary">Updating…</p>
            )}
            <div className="divide-y divide-border rounded-xl border border-border bg-surface px-2">
              {items.map((txn) => (
                <TransactionRow key={txn.id} {...toRowProps(txn)} onClick={() => openDetail(txn.id)} />
              ))}
            </div>
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="text-xs text-text-secondary">Showing {start}–{end} of {total}</p>
              <Pagination page={safePage - 1} pageCount={pageCount} onChange={(zeroBased) => setPage(zeroBased + 1)} />
            </div>
          </div>
        </>
      )}

      {/* Mobile "view all" parity link for screen-reader context */}
      <p className="sr-only">
        <Link to="/transactions">All transactions</Link> — {countActiveFilters(filters)} filters active.
      </p>

      <Drawer
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filters"
        description={activeCount > 0 ? `${activeCount} active` : undefined}
      >
        {draft && (
          <div className="space-y-4">
            <TransactionFilterFields
              values={draft}
              onChange={(patch) => setDraft((prev) => (prev ? { ...prev, ...patch } : prev))}
              searchInput={draft.search}
              onSearchInputChange={(value) => setDraft((prev) => (prev ? { ...prev, search: value } : prev))}
            />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => { setDraft({ type: 'all', status: 'all', from: '', to: '', search: '' }); }}>
                Clear
              </Button>
              <Button
                onClick={() => {
                  update(draft);
                  setSearchInput(draft.search);
                  setFiltersOpen(false);
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      <Outlet />
    </div>
  );
}
