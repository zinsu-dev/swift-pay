import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { formatNaira } from '@/lib/money';

export interface BalanceCardProps {
  /** Integer kobo — displayed only via formatNaira. */
  kobo: number;
  accountName?: string;
  accountNumber?: string;
  loading?: boolean;
  /** Controlled visibility. Omit for uncontrolled (internal toggle state). */
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
}

/**
 * BalanceCard — hero wallet card with hide/show toggle (shoulder privacy).
 * @example <BalanceCard kobo={24575000} accountNumber="0123456789" />
 */
export function BalanceCard({
  kobo,
  accountName = 'Adaeze Okafor',
  accountNumber = '0123456789',
  loading = false,
  visible: controlledVisible,
  defaultVisible = true,
  onVisibilityChange,
}: BalanceCardProps): React.JSX.Element {
  const [internalVisible, setInternalVisible] = useState(defaultVisible);
  const visible = controlledVisible ?? internalVisible;

  const toggle = (): void => {
    const next = !visible;
    if (controlledVisible === undefined) setInternalVisible(next);
    onVisibilityChange?.(next);
  };

  return (
    <section
      aria-label="Wallet balance"
      className="relative overflow-hidden rounded-xl bg-brand p-5 text-brand-foreground"
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand-foreground/10" />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-brand-foreground/5" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          {/* Full-opacity text: hierarchy comes from size/weight so the
              label still meets WCAG AA on the brand background. */}
          <p className="text-sm font-medium">Total balance</p>
          {loading ? (
            <div aria-label="Loading balance" className="mt-2 h-9 w-40 animate-pulse rounded-md bg-brand-foreground/20" />
          ) : (
            <p data-testid="balance-amount" className="money mt-1 text-3xl font-extrabold tracking-tight" aria-live="polite">
              {visible ? formatNaira(kobo) : '₦ ••••••'}
            </p>
          )}
          <p className="mt-1 text-sm">
            {accountName} • {visible ? accountNumber : '••••••••••'}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={visible}
          aria-label={visible ? 'Hide balance' : 'Show balance'}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-brand-foreground/15 hover:bg-brand-foreground/25"
        >
          {visible ? <EyeOff aria-hidden size={20} /> : <Eye aria-hidden size={20} />}
        </button>
      </div>
    </section>
  );
}
