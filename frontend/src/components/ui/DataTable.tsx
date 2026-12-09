import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { EmptyState } from './EmptyState';
import { Pagination } from './Pagination';
import { Skeleton } from './Skeleton';

export interface DataColumn<T> {
  key: string;
  header: string;
  /** Enable header sorting. Requires sortValue. */
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  /** Hide this column in the mobile card layout. */
  hideOnMobile?: boolean;
}

export interface DataTableProps<T> {
  columns: Array<DataColumn<T>>;
  rows: T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  pageSize?: number;
}

type SortDir = 'asc' | 'desc';

/**
 * DataTable — generic typed columns, sorting, pagination, skeleton loading,
 * empty state, and stacked cards below md.
 *
 * @example
 * <DataTable columns={[{ key:'name', header:'User', sortable:true, sortValue:u=>u.name, render:u=>u.name }]} rows={users} getRowId={u=>u.id} />
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  emptyTitle = 'Nothing here yet',
  emptyHint = 'Try adjusting your search or filters.',
  pageSize = 8,
}: DataTableProps<T>): React.JSX.Element {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [rows, pageSize]);

  const sorted = useMemo(() => {
    const column = columns.find((c) => c.key === sortKey);
    if (!column?.sortValue) return rows;
    const get = column.sortValue;
    return [...rows].sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, columns, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const toggleSort = (column: DataColumn<T>): void => {
    if (!column.sortable || !column.sortValue) return;
    if (sortKey !== column.key) {
      setSortKey(column.key);
      setSortDir('asc');
    } else {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    }
  };

  if (loading) {
    return (
      <div role="status" aria-label="Loading table" className="space-y-2">
        {Array.from({ length: pageSize }).map((_, i) => (
          <Skeleton key={i} variant="line" className="h-14" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} hint={emptyHint} />;
  }

  return (
    <div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
        <table className="w-full bg-surface text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-background">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={
                    column.sortable
                      ? sortKey === column.key
                        ? sortDir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                      : undefined
                  }
                  className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-text-secondary"
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(column)}
                      aria-label={`Sort by ${column.header}`}
                      className="inline-flex min-h-[44px] items-center gap-1 hover:text-text"
                    >
                      {column.header}
                      <ArrowUpDown aria-hidden size={14} />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pageRows.map((row) => (
              <tr key={getRowId(row)} className="hover:bg-brand-soft/50">
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3 text-text">
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card layout */}
      <div className="space-y-2 md:hidden">
        {pageRows.map((row) => (
          <div key={getRowId(row)} className="rounded-xl border border-border bg-surface p-4">
            {columns
              .filter((c) => !c.hideOnMobile)
              .map((column) => (
                <div key={column.key} className="flex items-center justify-between gap-3 py-1 text-sm">
                  <span className="shrink-0 text-text-muted">{column.header}</span>
                  <span className="min-w-0 text-right font-medium text-text">{column.render(row)}</span>
                </div>
              ))}
          </div>
        ))}
      </div>

      <div className={cn(pageCount <= 1 && 'hidden')}>
        <div className="mt-4 flex flex-col items-center gap-2">
          <p className="text-xs text-text-secondary">
            Page {safePage + 1} of {pageCount} • {sorted.length} rows
          </p>
          <Pagination page={safePage} pageCount={pageCount} onChange={setPage} />
        </div>
      </div>
    </div>
  );
}
