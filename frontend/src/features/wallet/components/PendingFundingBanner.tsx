import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Hourglass, X } from 'lucide-react';
import { useRecentTransactions } from '../hooks';
import { formatNaira } from '@/lib/money';

const DISMISSED_KEY_PREFIX = 'dismissed-funding-';

/**
 * Dashboard banner for an in-flight funding: links to the callback page
 * for live status. Dismissible per reference; disappears on its own once
 * the transaction resolves (the cached list refreshes).
 */
export function PendingFundingBanner(): React.JSX.Element | null {
  const recent = useRecentTransactions(10);
  const pending = (recent.data ?? []).find((txn) => txn.type === 'fund' && txn.status === 'pending');
  const [dismissed, setDismissed] = useState(false);

  if (!pending || dismissed) return null;

  let storedDismissed: string | null = null;
  try {
    storedDismissed = window.localStorage.getItem(`${DISMISSED_KEY_PREFIX}${pending.reference}`);
  } catch {
    storedDismissed = null;
  }
  if (storedDismissed) return null;

  const dismiss = (): void => {
    try {
      window.localStorage.setItem(`${DISMISSED_KEY_PREFIX}${pending.reference}`, '1');
    } catch {
      // Dismissal is a nicety; the banner resolves itself anyway.
    }
    setDismissed(true);
  };

  return (
    <div role="status" className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3">
      <Hourglass aria-hidden size={20} className="shrink-0 text-warning" />
      <p className="min-w-0 flex-1 text-sm text-text">
        Your <span className="money font-bold">{formatNaira(pending.amount)}</span> funding is still being confirmed.{' '}
        {/* High-contrast link text: text-brand on the amber tint fails AA,
            so the link uses body text with a brand underline instead. */}
        <Link to={`/fund/callback?reference=${encodeURIComponent(pending.reference)}`} className="font-semibold text-text underline decoration-brand decoration-2 underline-offset-2">
          Check status
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss funding notice"
        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-brand-soft hover:text-text"
      >
        <X aria-hidden size={18} />
      </button>
    </div>
  );
}
