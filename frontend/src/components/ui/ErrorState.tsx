import { WifiOff } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  hint?: string;
  retryLabel?: string;
  onRetry: () => void;
}

/**
 * ErrorState — failed loads always offer retry. role="alert" announces it.
 * @example <ErrorState title="Couldn't load wallet" onRetry={refetch} />
 */
export function ErrorState({
  title = 'Something went wrong',
  hint = 'Check your connection and try again.',
  retryLabel = 'Try again',
  onRetry,
}: ErrorStateProps): React.JSX.Element {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-xl border border-danger/25 bg-danger/5 px-6 py-12 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-danger/10">
        <WifiOff aria-hidden size={24} className="text-danger" />
      </span>
      <p className="text-base font-bold text-text">{title}</p>
      <p className="max-w-xs text-sm text-text-secondary">{hint}</p>
      <Button variant="secondary" size="sm" onClick={onRetry} className="mt-2">
        {retryLabel}
      </Button>
    </div>
  );
}
