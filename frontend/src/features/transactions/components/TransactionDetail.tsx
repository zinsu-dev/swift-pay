import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button, ErrorState, StatusBadge, useToast } from '@/components/ui';
import { formatDateTime } from '@/lib/date';
import { formatNaira } from '@/lib/money';
import { getTotalDebited, getTransactionMeta } from '../transactionMeta';
import type { Transaction } from '@/types';

export interface TransactionDetailProps {
  transaction: Transaction;
  /** Manual status refresh (visible while pending). */
  onRefresh: () => void;
  refreshing?: boolean;
}

function DetailRow({ label, children, money = false }: { label: string; children: React.ReactNode; money?: boolean }): React.JSX.Element {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 text-sm">
      <dt className="shrink-0 text-text-muted">{label}</dt>
      <dd className={money ? 'money text-right font-bold text-text' : 'min-w-0 text-right font-medium text-text'}>{children}</dd>
    </div>
  );
}

/**
 * Receipt content — plain-text narration (React escapes it), integer-kobo
 * totals, Lagos timestamps. Print-friendly (chrome hides via print CSS).
 */
export function TransactionDetail({ transaction, onRefresh, refreshing = false }: TransactionDetailProps): React.JSX.Element {
  const { success, error } = useToast();
  const [copied, setCopied] = useState(false);
  const meta = getTransactionMeta(transaction.type, transaction.direction);
  const isCredit = transaction.direction === 'credit';

  const copyReference = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(transaction.reference);
      setCopied(true);
      success({ title: 'Reference copied' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      error({ title: 'Copy failed', description: 'Long-press the reference to copy it manually.' });
    }
  };

  return (
    <div id="txn-receipt" className="space-y-4">
      <div className="text-center">
        <p className="text-sm font-medium text-text-secondary">{meta.label}</p>
        <p className={`money mt-1 text-3xl font-extrabold tracking-tight ${isCredit ? 'text-success' : 'text-text'}`}>
          {meta.sign}
          {formatNaira(transaction.amount)}
        </p>
        <div className="mt-2 flex justify-center">
          <StatusBadge status={transaction.status} />
        </div>
      </div>

      {transaction.status === 'failed' && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {transaction.failureReason ?? 'This transaction did not complete. You were not debited.'}
        </p>
      )}

      {transaction.status === 'pending' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-brand-soft px-3 py-2">
          <p className="text-sm font-medium text-text">Processing — usually settles in seconds.</p>
          <Button variant="secondary" size="sm" onClick={onRefresh} loading={refreshing}>
            Refresh status
          </Button>
        </div>
      )}

      <dl className="divide-y divide-border rounded-xl border border-border bg-background px-4 py-2">
        <DetailRow label="Type">{meta.label}</DetailRow>
        <DetailRow label="Date & time">{formatDateTime(transaction.createdAt)}</DetailRow>
        <DetailRow label="Reference">
          <span className="inline-flex items-center gap-1">
            <span className="break-all">{transaction.reference}</span>
            <button
              type="button"
              onClick={() => void copyReference()}
              aria-label="Copy reference"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-secondary hover:bg-brand-soft hover:text-text"
            >
              {copied ? <Check aria-hidden size={16} className="text-success" /> : <Copy aria-hidden size={16} />}
            </button>
          </span>
        </DetailRow>
        {transaction.counterpartyName && <DetailRow label="Counterparty">{transaction.counterpartyName}</DetailRow>}
        {transaction.narration && <DetailRow label="Narration">{transaction.narration}</DetailRow>}
        <DetailRow label="Fee" money>{formatNaira(transaction.fee)}</DetailRow>
        {transaction.direction === 'debit' && (
          <DetailRow label="Total debited" money>{formatNaira(getTotalDebited(transaction))}</DetailRow>
        )}
      </dl>

      <div className="no-print grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => void copyReference()}>
          Copy reference
        </Button>
        <Button variant="secondary" onClick={() => window.print()}>
          Download receipt
        </Button>
      </div>
      <Button
        variant="ghost"
        disabled
        title="In-app support chat is coming soon"
        aria-label="Report a problem (coming soon)"
        className="no-print w-full"
      >
        Report a problem
      </Button>
    </div>
  );
}

/** 404 panel for unknown transaction ids. */
export function TransactionNotFound({ onRetry }: { onRetry: () => void }): React.JSX.Element {
  return <ErrorState title="Transaction not found" hint="It may have been removed or the link is wrong." retryLabel="Try again" onRetry={onRetry} />;
}
