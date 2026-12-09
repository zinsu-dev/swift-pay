import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual emphasis. Only one primary per screen. */
  variant?: ButtonVariant;
  /** sm/md keep the 44px minimum touch target; icon is a 44px square. */
  size?: ButtonSize;
  /** Shows a spinner, sets aria-busy, and blocks clicks. */
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-brand-foreground hover:bg-brand-hover',
  secondary: 'border border-border bg-surface text-text hover:bg-brand-soft',
  ghost: 'text-text hover:bg-brand-soft',
  danger: 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3 text-sm',
  md: 'min-h-[44px] px-4 text-sm',
  lg: 'min-h-[52px] px-6 text-base',
  icon: 'size-[44px] p-0',
};

/**
 * Button — token-only, 44px minimum, loading-safe.
 * @example <Button variant="primary" size="lg" loading={sending}>Send ₦5,000</Button>
 * @example <Button variant="ghost" size="icon" aria-label="Close"><X /></Button>
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 aria-hidden className="animate-spin" />}
      {children}
      {loading && <span className="sr-only">Loading</span>}
    </button>
  );
});
