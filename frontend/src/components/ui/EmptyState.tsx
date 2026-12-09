import { Inbox } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  title?: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * EmptyState — shown when a list has no rows. Always offers context + next action.
 * @example <EmptyState title="No transactions yet" hint="…" actionLabel="Send money" onAction={go} />
 */
export function EmptyState({
  title = 'Nothing here yet',
  hint = 'Try adjusting your search or filters.',
  actionLabel,
  onAction,
}: EmptyStateProps): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft">
        <Inbox aria-hidden size={24} className="text-text-secondary" />
      </span>
      <p className="text-base font-bold text-text">{title}</p>
      <p className="max-w-xs text-sm text-text-secondary">{hint}</p>
      {actionLabel && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
