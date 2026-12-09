import { useRef } from 'react';
import { cn } from '@/lib/cn';

export interface PinInputProps {
  /** Boxes to show. @default 4 */
  length?: 4 | 6;
  /** Controlled digit string, e.g. "1234". */
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  /** Render dots instead of digits. @default false */
  masked?: boolean;
  label?: string;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  id?: string;
}

/**
 * PinInput — OTP/transaction-PIN boxes. Auto-advance, smart backspace,
 * full-code paste, optional masking. Digits only.
 *
 * @example
 * const [pin, setPin] = useState('');
 * <PinInput length={4} value={pin} onChange={setPin} onComplete={submit} error={pinError} />
 */
export function PinInput({
  length = 4,
  value,
  onChange,
  onComplete,
  masked = false,
  label = 'Enter PIN',
  error,
  disabled = false,
  autoFocus = false,
  id,
}: PinInputProps): React.JSX.Element {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const groupId = id ?? 'pin-input';

  const focusBox = (index: number): void => {
    refs.current[index]?.focus();
    refs.current[index]?.select();
  };

  const commit = (next: string): void => {
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  const handleBoxChange = (index: number, raw: string): void => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    if (!digit) return;
    const chars = value.split('');
    chars[index] = digit;
    const next = chars.join('').slice(0, length);
    commit(next);
    if (index < length - 1) focusBox(index + 1);
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== 'Backspace') return;
    event.preventDefault();
    if (value[index]) {
      commit(value.slice(0, index) + value.slice(index + 1));
    } else if (index > 0) {
      commit(value.slice(0, index - 1) + value.slice(index));
      focusBox(index - 1);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>): void => {
    event.preventDefault();
    const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!digits) return;
    commit(digits);
    focusBox(Math.min(digits.length, length - 1));
  };

  return (
    <div>
      <span id={`${groupId}-label`} className="mb-2 block text-sm font-semibold text-text">
        {label}
      </span>
      <div role="group" aria-labelledby={`${groupId}-label`} className="flex gap-2">
        {Array.from({ length }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type={masked ? 'password' : 'text'}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={1}
            disabled={disabled}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={autoFocus && i === 0}
            value={value[i] ?? ''}
            aria-label={`Digit ${i + 1} of ${length}`}
            aria-invalid={Boolean(error)}
            onChange={(e) => handleBoxChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            className={cn(
              'h-12 min-h-[44px] w-full min-w-0 flex-1 rounded-md border bg-surface text-center text-lg font-bold text-text',
              'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50',
              error ? 'border-danger' : 'border-border',
            )}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
