import { forwardRef, useEffect, useState, type InputHTMLAttributes } from 'react';
import { toKobo } from '@/lib/money';
import { Input } from './Input';

export interface MoneyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'inputMode' | 'defaultValue'> {
  label?: string;
  helper?: string;
  error?: string;
  /** Controlled kobo value. Omit for uncontrolled (typing) mode. */
  valueKobo?: number | null;
  defaultKobo?: number | null;
  /** Integer kobo (or null when empty/incomplete). String shown is always toKobo-parseable. */
  onValueChange?: (kobo: number | null) => void;
}

function koboToDisplay(kobo: number | null): string {
  if (kobo === null) return '';
  const int = Math.floor(kobo / 100).toLocaleString('en-NG');
  return `${int}.${String(kobo % 100).padStart(2, '0')}`;
}

/**
 * MoneyInput — ₦ prefix, live thousand separators, integer-kobo output.
 * Typing "1500" shows "1,500" and reports 150000 via onValueChange.
 * No floating-point math: grouping is display-only, parsing via toKobo().
 *
 * @example <MoneyInput label="Amount" onValueChange={(k) => setKobo(k)} error={k === null ? 'Enter an amount' : undefined} />
 */
export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput(
  { label = 'Amount', helper, error, valueKobo, defaultKobo, onValueChange, ...rest },
  ref,
) {
  const [display, setDisplay] = useState(() => koboToDisplay(valueKobo ?? defaultKobo ?? null));

  // Controlled mode: mirror external kobo (integer math only).
  useEffect(() => {
    if (valueKobo !== undefined) setDisplay(koboToDisplay(valueKobo));
  }, [valueKobo]);

  return (
    <Input
      ref={ref}
      label={label}
      helper={helper}
      error={error}
      inputMode="decimal"
      autoComplete="off"
      placeholder="0.00"
      aria-label={`${label} in Naira`}
      value={display}
      leftAddon={
        <span aria-hidden className="text-base font-bold text-text-secondary">
          ₦
        </span>
      }
      onChange={(event) => {
        const stripped = event.target.value.replace(/[₦\s,]/g, '');
        if (stripped === '') {
          setDisplay('');
          onValueChange?.(null);
          return;
        }
        // Allow in-progress typing ("1500.", "12.5"); ignore anything else.
        if (!/^\d+(\.(\d{0,2})?)?$/.test(stripped)) return;
        if (stripped.replace('.', '').length > 15) return;

        const [intPart, fracPart] = stripped.split('.');
        const grouped = Number(intPart).toLocaleString('en-NG');
        setDisplay(fracPart === undefined ? grouped : `${grouped}.${fracPart}`);

        const complete = stripped.endsWith('.') ? stripped.slice(0, -1) : stripped;
        onValueChange?.(toKobo(complete));
      }}
      {...rest}
    />
  );
});
