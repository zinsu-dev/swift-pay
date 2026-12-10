import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Button, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatNaira } from '@/lib/money';
import { useAdminStats } from '../hooks';
import { AdminSubNav } from '../components/AdminSubNav';

function StatCard({ label, value, money = false }: { label: string; value: string; money?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-text-secondary">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold text-text ${money ? 'money' : ''}`} data-testid={`stat-${label}`}>
        {value}
      </p>
    </div>
  );
}

/** Admin overview: headline stats plus the latest flagged transactions. */
export function AdminOverviewPage(): React.JSX.Element {
  useDocumentTitle('Admin overview');
  const stats = useAdminStats();

  return (
    <div className="space-y-4">
      <PageHeader title="Admin overview" description="Platform health at a glance. Only visible to admins." />
      <AdminSubNav />

      {stats.isPending && (
        <div role="status" aria-label="Loading admin stats" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
      )}

      {stats.isError && (
        <ErrorState
          title="Couldn't load platform stats"
          hint="Check your connection and try again."
          onRetry={() => stats.refetch()}
        />
      )}

      {stats.data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total users" value={stats.data.totalUsers.toLocaleString('en-NG')} />
            <StatCard label="Active users" value={stats.data.activeUsers.toLocaleString('en-NG')} />
            <StatCard label="Frozen users" value={stats.data.frozenUsers.toLocaleString('en-NG')} />
            <StatCard label="Pending txns" value={stats.data.pendingCount.toLocaleString('en-NG')} />
            <StatCard label="Failed txns" value={stats.data.failedCount.toLocaleString('en-NG')} />
            <StatCard label="Flagged txns" value={stats.data.flaggedCount.toLocaleString('en-NG')} />
            <div className="col-span-2 lg:col-span-2">
              <StatCard label="Total volume" value={formatNaira(stats.data.totalVolume)} money />
            </div>
          </div>

          {stats.data.flaggedCount > 0 && (
            <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
              <p className="font-semibold text-text">
                <AlertTriangle aria-hidden size={16} className="mr-1 inline text-warning" />
                {stats.data.flaggedCount} transaction{stats.data.flaggedCount === 1 ? '' : 's'} need{stats.data.flaggedCount === 1 ? 's' : ''} review.
              </p>
              <Link to="/admin/transactions?flagged=true" className="mt-1 inline-block min-h-[44px] py-2 text-sm font-semibold text-brand hover:underline">
                Review flagged transactions
              </Link>
            </div>
          )}
        </>
      )}

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-bold text-text">Getting started</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Use Users to search accounts and freeze suspicious ones, and Transactions to review flagged activity. Every admin action is recorded with who did it and when.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Link to="/admin/users" className="block">
            <Button variant="secondary" className="w-full sm:w-auto">Browse users</Button>
          </Link>
          <Link to="/admin/transactions" className="block">
            <Button variant="secondary" className="w-full sm:w-auto">Review transactions</Button>
          </Link>
        </div>
      </div>

      {stats.data && stats.data.totalUsers === 0 && (
        <EmptyState title="No users yet" hint="New registrations will show up here." />
      )}
    </div>
  );
}
