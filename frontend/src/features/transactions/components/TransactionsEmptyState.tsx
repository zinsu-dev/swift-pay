import { EmptyState } from '@/components/ui';

export interface TransactionsEmptyStateProps {
  /** True when filters/search narrow the list (vs. a genuinely empty wallet). */
  filtered: boolean;
  onClearFilters?: () => void;
  onFundWallet?: () => void;
}

/**
 * Empty states done right: "no data" for new wallets (routes to /fund),
 * "no matches" with a way out when filters are active.
 */
export function TransactionsEmptyState({ filtered, onClearFilters, onFundWallet }: TransactionsEmptyStateProps): React.JSX.Element {
  if (filtered) {
    return (
      <EmptyState
        title="No results match your filters"
        hint="Try widening the date range or clearing a filter."
        actionLabel="Clear filters"
        onAction={onClearFilters}
      />
    );
  }
  return (
    <EmptyState
      title="No transactions yet"
      hint="Fund your wallet to get started."
      actionLabel="Fund wallet"
      onAction={onFundWallet}
    />
  );
}
