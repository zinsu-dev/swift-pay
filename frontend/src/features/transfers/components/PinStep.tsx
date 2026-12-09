import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { Button, PinInput } from '@/components/ui';
import { PIN_LENGTH, PIN_MAX_ATTEMPTS } from '../config';

export interface PinStepProps {
  value: string;
  onChange: (pin: string) => void;
  onSubmit: () => void;
  error?: string;
  submitting: boolean;
  attempts: number;
  /** Epoch ms until which entry stays locked, or null. */
  lockedUntil: number | null;
  onBack: () => void;
}

function remainingSeconds(lockedUntil: number): number {
  return Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
}

/**
 * Conditional PIN gate: masked entry, PIN cleared on every error by the
 * flow reducer, hard lockout with a live countdown after max attempts.
 */
export function PinStep({ value, onChange, onSubmit, error, submitting, attempts, lockedUntil, onBack }: PinStepProps): React.JSX.Element {
  const locked = lockedUntil !== null && lockedUntil > Date.now();
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (!locked) return;
    const timer = setInterval(() => forceTick((n) => n + 1), 500);
    return () => clearInterval(timer);
  }, [locked, lockedUntil]);

  const secondsLeft = lockedUntil === null ? 0 : remainingSeconds(lockedUntil);

  return (
    <div className="space-y-4">
      {locked ? (
        <div role="alert" className="flex flex-col items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-6 py-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-danger/10">
            <Lock aria-hidden size={24} className="text-danger" />
          </span>
          <p className="text-base font-bold text-text">Too many attempts</p>
          <p className="text-sm text-text-secondary" aria-live="polite">
            {secondsLeft > 0
              ? `For your safety, try again in ${secondsLeft} second${secondsLeft === 1 ? '' : 's'}.`
              : 'You can try again now.'}
          </p>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          className="space-y-4"
        >
          <PinInput
            length={PIN_LENGTH}
            value={value}
            onChange={onChange}
            masked
            autoFocus
            label="Enter transaction PIN"
            error={error}
            disabled={submitting}
          />
          {attempts > 0 && !error && (
            <p className="text-xs text-text-secondary">
              {attempts} failed attempt{attempts === 1 ? '' : 's'}. {PIN_MAX_ATTEMPTS - attempts} remaining before lockout.
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={value.length !== PIN_LENGTH}>
            Authorize transfer
          </Button>
        </form>
      )}
      <Button variant="ghost" onClick={onBack} disabled={submitting} className="w-full">
        Back
      </Button>
    </div>
  );
}
