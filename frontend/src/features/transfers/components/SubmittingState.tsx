import { useEffect, useState } from 'react';
import { SLOW_NOTICE_MS } from '../config';

/**
 * Submitting screen: blocks all inputs while the transfer is in flight.
 * Past 10s it reassures ("still processing") and never auto-resubmits —
 * the same idempotency key stays put until the user acts.
 */
export function SubmittingState({ startedAt }: { startedAt: number | null }): React.JSX.Element {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const base = startedAt ?? Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - base), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  return (
    <div role="status" aria-label="Sending transfer" className="flex flex-col items-center gap-3 py-10 text-center">
      <span aria-hidden className="size-10 animate-spin rounded-full border-[3px] border-border border-t-brand" />
      <p className="text-base font-bold text-text">Sending your transfer…</p>
      <p className="text-sm text-text-secondary">Do not close this page.</p>
      {elapsed >= SLOW_NOTICE_MS && (
        <p className="max-w-xs rounded-md bg-brand-soft px-3 py-2 text-sm font-medium text-text" aria-live="polite">
          Still processing, please don&apos;t resend — your transfer is safe and will land once.
        </p>
      )}
    </div>
  );
}
