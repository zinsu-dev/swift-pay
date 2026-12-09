import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Visible label (never placeholder-only). */
  label: string;
  helper?: string;
  error?: string;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
}

/**
 * Input — RHF-compatible via forwardRef (`{...register('phone')}` works).
 * @example <Input label="Phone number" error="Enter a valid phone" {...register('phone')} />
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helper, error, leftAddon, rightAddon, id, required, disabled, className, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? `input-${autoId}`;
  const helperId = helper ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="w-full">
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-text">
        {label} {required && <span aria-hidden className="text-danger">*</span>}
      </label>
      <div
        className={cn(
          'flex min-h-[44px] items-center gap-2 rounded-md border bg-surface px-3 transition-colors',
          'focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand',
          error ? 'border-danger' : 'border-border',
          disabled && 'opacity-50',
        )}
      >
        {leftAddon && <span className="shrink-0 text-text-muted">{leftAddon}</span>}
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={[helperId, errorId].filter(Boolean).join(' ') || undefined}
          className={cn(
            'h-[42px] w-full bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none disabled:cursor-not-allowed',
            className,
          )}
          {...rest}
        />
        {rightAddon && <span className="shrink-0 text-text-muted">{rightAddon}</span>}
      </div>
      {helper && !error && (
        <p id={helperId} className="mt-1.5 text-xs text-text-secondary">
          {helper}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});
