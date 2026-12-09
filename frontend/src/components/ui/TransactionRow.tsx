import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { formatNaira } from '@/lib/money';
import { cn } from '@/lib/cn';

export type TransactionType = 'credit' | 'debit';

export interface TransactionRowProps {
  title: string;
  /** Pre-formatted display date, e.g. "Today, 09:12". */
  date: string;
  /** Integer kobo. Sign is derived from `type`. */
  amountKobo: number;
  type: TransactionType;
  category?: string;
  onClick?: () => void;
}

/**
 * TransactionRow — credits show "+" in success, debits "−" in neutral.
 * Amount is integer kobo, rendered via formatNaira with .money numerals.
 * @example <TransactionRow title="Transfer to Chiamaka" date="Today" amountKobo={2500000} type="debit" />
 */
export function TransactionRow({
  title,
  date,
  amountKobo,
  type,
  category,
  onClick,
}: TransactionRowProps): React.JSX.Element {
  const isCredit = type === 'credit';
  const sign = isCredit ? '+' : '−';

  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-full',
          isCredit ? 'bg-success/10 text-success' : 'bg-brand-soft text-text-secondary',
        )}
      >
        {isCredit ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-text">{title}</span>
        <span className="block truncate text-xs text-text-muted">
          {date}
          {category ? ` • ${category}` : ''}
        </span>
      </span>
      <span
        data-testid="txn-amount"
        className={cn('money shrink-0 text-sm font-bold', isCredit ? 'text-success' : 'text-text')}
      >
        {sign}
        {formatNaira(Math.abs(amountKobo))}
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${title}, ${isCredit ? 'credit' : 'debit'}, ${date}`}
        className="flex min-h-[60px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-brand-soft"
      >
        {content}
      </button>
    );
  }
  return (
    <div className="flex min-h-[60px] w-full items-center gap-3 px-2 py-2">
      {content}
    </div>
  );
}
