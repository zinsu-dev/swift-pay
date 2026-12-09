import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type StatusTone = 'pending' | 'success' | 'failed';

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status: StatusTone;
  label?: string;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  pending: 'border-warning/25 bg-warning/10 text-warning',
  success: 'border-success/25 bg-success/10 text-success',
  failed: 'border-danger/25 bg-danger/10 text-danger',
};

/**
 * StatusBadge — the only three tones allowed. Never custom colors.
 * @example <StatusBadge status="pending" /> <StatusBadge status="success" label="Completed" />
 */
export function StatusBadge({ status, label, className, ...rest }: StatusBadgeProps): React.JSX.Element {
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
        TONE_CLASSES[status],
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label ?? status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
