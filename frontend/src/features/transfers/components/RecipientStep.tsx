import { UserX } from 'lucide-react';
import { Avatar, Button, EmptyState, ErrorState, SearchField, Skeleton } from '@/components/ui';
import { useRecentTransactions } from '@/features/wallet/hooks';
import type { Recipient } from '@/types';

export interface RecipientStepProps {
  search: string;
  onSearchChange: (value: string) => void;
  results: Recipient[] | undefined;
  searching: boolean;
  searchError: boolean;
  onRetrySearch: () => void;
  selected: Recipient | null;
  onSelect: (recipient: Recipient) => void;
  onClear: () => void;
  selfId: string | null;
}

/**
 * Step 1 — find who to pay. Live search (≥3 chars), recent recipients from
 * cached transfers, self-transfer blocked with a clear message.
 */
export function RecipientStep({
  search,
  onSearchChange,
  results,
  searching,
  searchError,
  onRetrySearch,
  selected,
  onSelect,
  onClear,
  selfId,
}: RecipientStepProps): React.JSX.Element {
  const recent = useRecentTransactions(10);
  const recentNames = (recent.data ?? [])
    .filter((txn) => txn.direction === 'debit' && txn.counterpartyName)
    .map((txn) => txn.counterpartyName as string)
    .filter((name, index, all) => all.indexOf(name) === index)
    .slice(0, 5);

  if (selected) {
    const isSelf = selfId !== null && selected.id === selfId;
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
          <Avatar name={selected.name} src={selected.avatarUrl} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-text">{selected.name}</p>
            <p className="truncate text-xs text-text-secondary">
              {selected.username ? `@${selected.username} • ` : ''}
              {selected.maskedEmail}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClear}>
            Change
          </Button>
        </div>
        {isSelf && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
            You can&apos;t send money to yourself. Choose another recipient.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <SearchField label="Recipient" value={search} onChange={onSearchChange} placeholder="Name, username or email…" />

      {search.trim().length > 0 && search.trim().length < 3 && (
        <p className="text-sm text-text-secondary">Keep typing — search starts at 3 characters.</p>
      )}

      {search.trim().length >= 3 && searching && (
        <div role="status" aria-label="Searching recipients" className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} variant="line" className="h-14" />
          ))}
        </div>
      )}

      {search.trim().length >= 3 && !searching && searchError && (
        <ErrorState title="Couldn't search recipients" hint="Check your connection and try again." onRetry={onRetrySearch} />
      )}

      {search.trim().length >= 3 && !searching && !searchError && results && results.length === 0 && (
        <EmptyState title="No recipients found" hint="Check the spelling or try an email address." />
      )}

      {search.trim().length >= 3 && !searching && !searchError && results && results.length > 0 && (
        <ul aria-label="Matching recipients" className="divide-y divide-border rounded-xl border border-border bg-surface">
          {results.map((recipient) => {
            const isSelf = selfId !== null && recipient.id === selfId;
            return (
              <li key={recipient.id}>
                <button
                  type="button"
                  onClick={() => onSelect(recipient)}
                  aria-label={isSelf ? `${recipient.name} (this is you)` : `Send to ${recipient.name}`}
                  className="flex min-h-[60px] w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-brand-soft"
                >
                  <Avatar name={recipient.name} src={recipient.avatarUrl} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-text">
                      {recipient.name}
                      {isSelf && <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs text-text-secondary">You</span>}
                    </span>
                    <span className="block truncate text-xs text-text-muted">
                      {recipient.username ? `@${recipient.username} • ` : ''}
                      {recipient.maskedEmail}
                    </span>
                  </span>
                </button>
                {isSelf && (
                  <p className="flex items-center gap-1.5 px-3 pb-2 text-xs font-medium text-danger">
                    <UserX aria-hidden size={14} /> You can&apos;t send money to yourself.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {search.trim().length === 0 && recentNames.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-text">Recent</p>
          <div className="flex flex-wrap gap-2">
            {recentNames.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => onSearchChange(name)}
                className="flex min-h-[44px] items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold text-text transition-colors hover:bg-brand-soft"
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {search.trim().length === 0 && (
        <p className="text-sm text-text-secondary">Search for anyone on SwiftPay by name, username, or email.</p>
      )}
    </div>
  );
}
