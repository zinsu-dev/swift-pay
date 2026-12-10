import { formatNaira } from '@/lib/money';
import { getTransactionMeta } from '@/features/transactions/transactionMeta';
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
  /** Wallet transaction type for consistent labels/icons. Defaults to transfer. */
  txnType?: 'fund' | 'transfer' | 'withdrawal';
  onClick?: () => void;
}

/**
 * TransactionRow — credits show "+" in success, debits "−" in neutral.
 * Amount is integer kobo, rendered via formatNaira with .money numerals.
 * Icon and sign come from the shared transactionMeta config.
 * @example <TransactionRow title="Transfer to Chiamaka" date="Today" amountKobo={2500000} type="debit" />
 */
export function TransactionRow({
  title,
  date,
  amountKobo,
  type,
  category,
  txnType = 'transfer',
  onClick,
}: TransactionRowProps): React.JSX.Element {
  const isCredit = type === 'credit';
  const meta = getTransactionMeta(txnType, type);
  const sign = meta.sign;
  const Icon = meta.icon;

  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-full',
          isCredit ? 'bg-success/10 text-success' : 'bg-brand-soft text-text-secondary',
        )}
      >
        <Icon size={20} />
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
    // Accessible name contains every piece of visible text (WCAG 2.5.3
    // Label in Name): title, category, signed amount and date.
    const label = `${title}${category ? `, ${category}` : ''}, ${isCredit ? 'credit' : 'debit'} of ${sign}${formatNaira(Math.abs(amountKobo))}, ${date}`;
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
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
