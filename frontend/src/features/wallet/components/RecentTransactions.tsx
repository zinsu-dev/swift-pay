import { Link, useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, Skeleton, TransactionRow } from '@/components/ui';
import { useRecentTransactions } from '@/features/wallet/hooks';
import type { Transaction } from '@/types';

function toRowProps(txn: Transaction): { title: string; date: string; amountKobo: number; type: 'credit' | 'debit'; category: string } {
  const title = txn.counterpartyName ?? txn.narration ?? txn.reference;
  const date = new Date(txn.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
  return {
    title,
    date,
    amountKobo: txn.amount,
    type: txn.direction,
    category: txn.type.charAt(0).toUpperCase() + txn.type.slice(1),
  };
}

/**
 * Recent-transactions block: independent loading / error / empty / success
 * states so a failure here never blanks the rest of the dashboard.
 */
export function RecentTransactions(): React.JSX.Element {
  const navigate = useNavigate();
  const recent = useRecentTransactions(5);

  return (
    <section aria-label="Recent transactions">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-base font-bold text-text">Recent</h2>
        <Link to="/transactions" className="flex min-h-[44px] items-center text-sm font-semibold text-brand hover:underline">
          View all
        </Link>
      </div>

      {recent.isPending && (
        <div role="status" aria-label="Loading recent transactions" className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="line" className="h-14" />
          ))}
        </div>
      )}

      {recent.isError && !recent.isPending && (
        <ErrorState title="Couldn't load transactions" hint="Your balance above is still up to date." onRetry={() => recent.refetch()} />
      )}

      {recent.data && recent.data.length === 0 && (
        <EmptyState
          title="No transactions yet"
          hint="Fund your wallet to get started."
          actionLabel="Fund wallet"
          onAction={() => navigate('/fund')}
        />
      )}

      {recent.data && recent.data.length > 0 && (
        <div className="divide-y divide-border rounded-xl border border-border bg-surface px-2">
          {recent.data.map((txn) => (
            <TransactionRow key={txn.id} {...toRowProps(txn)} onClick={() => navigate(`/transactions/${txn.id}`)} />
          ))}
        </div>
      )}
    </section>
  );
}
