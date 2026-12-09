import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Drawer, Skeleton, useToast } from '@/components/ui';
import { useTransaction } from '../hooks';
import { TransactionDetail, TransactionNotFound } from '../components/TransactionDetail';

/**
 * Detail route (/transactions/:id). Desktop: side drawer over the list.
 * Mobile: bottom sheet. Direct URLs render the list behind the drawer.
 * Closing preserves the list's filters and page (search params are kept).
 */
export function TransactionDetailPage(): React.JSX.Element {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { error } = useToast();
  const detail = useTransaction(id, { pollWhilePending: true });

  const close = (): void => {
    navigate({ pathname: '/transactions', search: location.search }, { replace: true });
  };

  const title = detail.data
    ? (detail.data.counterpartyName ?? detail.data.narration ?? detail.data.reference)
    : 'Transaction details';

  return (
    <Drawer open onOpenChange={(open) => { if (!open) close(); }} title={title} description={detail.data ? detail.data.reference : undefined}>
      {detail.isPending && (
        <div role="status" aria-label="Loading transaction" className="space-y-2">
          <Skeleton variant="line" className="h-10" />
          <Skeleton variant="card" />
        </div>
      )}

      {detail.isError && (
        <TransactionNotFound
          onRetry={() => {
            detail.refetch().catch(() => error({ title: 'Still unavailable', description: 'Check your connection and try again.' }));
          }}
        />
      )}

      {detail.data && (
        <TransactionDetail
          transaction={detail.data}
          onRefresh={() => {
            detail.refetch().catch(() => error({ title: 'Still processing', description: 'Check back in a moment.' }));
          }}
          refreshing={detail.isRefetching}
        />
      )}
    </Drawer>
  );
}
