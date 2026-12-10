import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, StatusBadge, useToast } from '@/components/ui';
import { formatDateTime } from '@/lib/date';
import { formatNaira } from '@/lib/money';
import { getTotalDebited } from '@/features/transactions/transactionMeta';
import type { Transaction } from '@/types';

export interface SuccessReceiptProps {
  result: Transaction;
  onSendAnother: () => void;
}

/**
 * Success receipt: animated check (motion-safe; the global stylesheet
 * removes motion for prefers-reduced-motion), integer-kobo totals,
 * copyable reference, Lagos timestamp, and next actions.
 */
export function SuccessReceipt({ result, onSendAnother }: SuccessReceiptProps): React.JSX.Element {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [copied, setCopied] = useState(false);
  const pending = result.status === 'pending';

  const copyReference = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(result.reference);
      setCopied(true);
      success({ title: 'Reference copied' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      error({ title: 'Copy failed', description: 'Long-press the reference to copy it manually.' });
    }
  };

  return (
    <div id="send-receipt" className="space-y-4 text-center">
      <span aria-hidden className="animate-check-pop mx-auto flex size-16 items-center justify-center rounded-full bg-success/10">
        <Check size={32} className="text-success" strokeWidth={3} />
      </span>
      <div>
        <h2 className="text-xl font-extrabold text-text">Transfer sent</h2>
        <p className="money mt-1 text-3xl font-extrabold tracking-tight text-text">{formatNaira(result.amount)}</p>
        <p className="mt-1 text-sm text-text-secondary">to {result.counterpartyName ?? 'recipient'}</p>
        <div className="mt-2 flex justify-center">
          <StatusBadge status={pending ? 'pending' : 'success'} />
        </div>
      </div>

      {pending && (
        <p className="rounded-md bg-brand-soft px-3 py-2 text-sm font-medium text-text" role="status">
          Processing — the money is on its way and the status will update shortly.
        </p>
      )}

      <dl className="space-y-1 rounded-xl border border-border bg-surface px-4 py-3 text-left text-sm">
        <div className="flex items-center justify-between gap-4 py-1">
          <dt className="text-text-muted">Reference</dt>
          <dd className="flex items-center gap-1 font-semibold text-text">
            <span className="break-all" data-testid="transfer-reference">{result.reference}</span>
            <button
              type="button"
              onClick={() => void copyReference()}
              aria-label="Copy reference"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-secondary hover:bg-brand-soft hover:text-text"
            >
              {copied ? <Check aria-hidden size={16} className="text-success" /> : <Copy aria-hidden size={16} />}
            </button>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-1">
          <dt className="text-text-muted">Date &amp; time</dt>
          <dd className="text-right font-medium text-text">{formatDateTime(result.createdAt)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-1">
          <dt className="text-text-muted">Fee</dt>
          <dd className="money text-right font-semibold text-text">{formatNaira(result.fee)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border py-1 pt-2">
          <dt className="font-semibold text-text">Total debited</dt>
          <dd className="money text-right font-extrabold text-text">{formatNaira(getTotalDebited(result))}</dd>
        </div>
      </dl>

      <div className="no-print grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onSendAnother}>
          Send another
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/transactions/${result.id}`)}>
          View transaction
        </Button>
      </div>
      <Button variant="ghost" onClick={() => navigate('/dashboard')} className="no-print w-full">
        Back to dashboard
      </Button>
    </div>
  );
}
