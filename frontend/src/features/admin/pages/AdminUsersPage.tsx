import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Avatar, DataTable, EmptyState, ErrorState, Pagination, SearchField, Select, StatusBadge, type DataColumn } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDateShort } from '@/lib/date';
import { formatNaira } from '@/lib/money';
import { useAdminUsers } from '../hooks';
import { AdminSubNav } from '../components/AdminSubNav';
import type { AdminUser, AdminUserStatus, AdminUserStatusFilter } from '@/types';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'frozen', label: 'Frozen' },
  { value: 'pending', label: 'Pending KYC' },
];

function statusTone(status: AdminUserStatus): 'success' | 'pending' | 'failed' {
  if (status === 'active') return 'success';
  if (status === 'pending') return 'pending';
  return 'failed';
}

function statusLabel(status: AdminUserStatus): string {
  if (status === 'active') return 'Active';
  if (status === 'pending') return 'Pending KYC';
  return 'Frozen';
}

const COLUMNS: Array<DataColumn<AdminUser>> = [
  {
    key: 'user',
    header: 'User',
    sortable: true,
    sortValue: (u) => u.name.toLowerCase(),
    render: (u) => (
      <span className="flex items-center gap-3">
        <Avatar name={u.name} size="sm" />
        <span>
          <span className="block font-semibold text-text">{u.name}</span>
          <span className="block text-xs text-text-muted">{u.email}</span>
        </span>
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    render: (u) => <StatusBadge status={statusTone(u.status)} label={statusLabel(u.status)} />,
  },
  {
    key: 'balance',
    header: 'Balance',
    sortable: true,
    sortValue: (u) => u.walletBalance,
    render: (u) => <span className="money font-semibold text-text">{formatNaira(u.walletBalance)}</span>,
  },
  {
    key: 'joined',
    header: 'Joined',
    sortable: true,
    sortValue: (u) => u.createdAt,
    render: (u) => <span className="whitespace-nowrap">{formatDateShort(u.createdAt)}</span>,
  },
  {
    key: 'actions',
    header: 'Actions',
    render: (u) => (
      <Link to={`/admin/users/${u.id}`} className="text-sm font-semibold text-brand hover:underline" onClick={(event) => event.stopPropagation()}>
        View
      </Link>
    ),
  },
];

/** Admin users: search + status filter in the URL, server pagination. */
export function AdminUsersPage(): React.JSX.Element {
  useDocumentTitle('Admin · Users');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const statusParam = searchParams.get('status');
  const status: AdminUserStatusFilter = statusParam === 'active' || statusParam === 'frozen' || statusParam === 'pending' ? statusParam : 'all';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [searchInput, setSearchInput] = useState(search);
  useEffect(() => {
    setSearchInput(search);
  }, [search]);
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  useEffect(() => {
    if (debouncedSearch === search) return;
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

  const query = useMemo(
    () => ({ search: search === '' ? undefined : search, status, page, pageSize: PAGE_SIZE }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search, status, page],
  );
  const users = useAdminUsers(query);
  const total = users.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);

  const setParam = (patch: { status?: AdminUserStatusFilter; page?: number }): void => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (patch.status !== undefined) {
          if (patch.status === 'all') next.delete('status');
          else next.set('status', patch.status);
        }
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

  return (
    <div className="space-y-4">
      <PageHeader title="Users" description="Search accounts, inspect activity, and freeze suspicious ones." />
      <AdminSubNav />

      <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
        <SearchField label="Search users" value={searchInput} onChange={setSearchInput} placeholder="Name or email…" />
        <Select
          label="Status"
          value={status}
          onValueChange={(value) => setParam({ status: value as AdminUserStatusFilter })}
          options={STATUS_OPTIONS}
          placeholder="All statuses"
        />
      </div>

      {users.isPending && (
        <div role="status" aria-label="Loading users" className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      )}
      {users.isError && !users.isPending && (
        <ErrorState title="Couldn't load users" hint="Check your connection and try again." onRetry={() => users.refetch()} />
      )}
      {users.data && users.data.items.length === 0 && (
        <EmptyState title="No users found" hint="Try a different search or status filter." />
      )}

      {users.data && users.data.items.length > 0 && (
        <>
          <div className="hidden md:block">
            <DataTable
              columns={COLUMNS}
              rows={users.data.items}
              getRowId={(u) => u.id}
              fetching={users.isFetching && !users.isPending}
              onRowClick={(u) => navigate(`/admin/users/${u.id}`)}
              pagination={{
                page: safePage - 1,
                pageCount,
                onPageChange: (zeroBased) => setParam({ page: zeroBased + 1 }),
                totalLabel: `Showing ${total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, total)} of ${total}`,
              }}
            />
          </div>
          <div className="space-y-2 md:hidden">
            {users.isFetching && !users.isPending && (
              <p role="status" className="px-1 text-xs font-medium text-text-secondary">Updating…</p>
            )}
            <ul className="space-y-2">
              {users.data.items.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/users/${u.id}`)}
                    aria-label={`View ${u.name}`}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left"
                  >
                    <Avatar name={u.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-text">{u.name}</span>
                      <span className="block truncate text-xs text-text-muted">{u.email}</span>
                      <span className="money mt-0.5 block text-xs font-semibold text-text">{formatNaira(u.walletBalance)}</span>
                    </span>
                    <StatusBadge status={statusTone(u.status)} label={statusLabel(u.status)} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="text-xs text-text-secondary">
                Showing {total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, total)} of {total}
              </p>
              <Pagination page={safePage - 1} pageCount={pageCount} onChange={(zeroBased) => setParam({ page: zeroBased + 1 })} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
