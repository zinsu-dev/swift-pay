import { useMemo } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, ErrorState, Input, MoneyInput, Skeleton } from '@/components/ui';
import { maxSendable, previewTransferFee } from '@/lib/fees';
import { formatNaira } from '@/lib/money';
import { createSendAmountSchema, type SendAmountValues } from '../validation';
import { MAX_NARRATION_LENGTH } from '../config';

export interface AmountStepProps {
  balanceKobo: number | null;
  balanceLoading: boolean;
  balanceError: boolean;
  onRetryBalance: () => void;
  initialAmount: number | null;
  initialNarration: string;
  onContinue: (amountKobo: number, narration: string) => void;
}

/**
 * Step 2 — amount + optional narration. RHF + Zod: required, ≥ ₦100,
 * cannot exceed the live balance. Fee preview + total use integer math.
 */
export function AmountStep({
  balanceKobo,
  balanceLoading,
  balanceError,
  onRetryBalance,
  initialAmount,
  initialNarration,
  onContinue,
}: AmountStepProps): React.JSX.Element {
  const schema = useMemo(() => createSendAmountSchema(balanceKobo), [balanceKobo]);
  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SendAmountValues>({
    // The schema accepts unknown input and outputs a validated integer;
    // the cast bridges RHF's nullable field type to the schema output.
    resolver: zodResolver(schema) as Resolver<SendAmountValues>,
    defaultValues: { amountKobo: initialAmount, narration: initialNarration },
  });

  const amount = watch('amountKobo');
  const narration = watch('narration');
  const fee = amount === null ? 0 : previewTransferFee(amount);
  const total = amount === null ? null : amount + fee;
  const totalExceedsBalance = total !== null && balanceKobo !== null && total > balanceKobo;

  if (balanceLoading) {
    return (
      <div role="status" aria-label="Loading balance" className="space-y-2">
        <Skeleton variant="line" className="h-11" />
        <Skeleton variant="line" className="h-11" />
      </div>
    );
  }

  if (balanceError) {
    return <ErrorState title="Couldn't load balance" hint="We need your balance to validate the amount." onRetry={onRetryBalance} />;
  }

  return (
    <form
      onSubmit={handleSubmit((values) => {
        if (values.amountKobo === null) return;
        onContinue(values.amountKobo, values.narration);
      })}
      noValidate
      className="space-y-4"
    >
      {balanceKobo !== null && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-soft px-4 py-3">
          <p className="text-sm text-text-secondary">
            Available balance{' '}
            <span className="money font-bold text-text">{formatNaira(balanceKobo)}</span>
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setValue('amountKobo', maxSendable(balanceKobo), { shouldValidate: true })}
          >
            Use full balance
          </Button>
        </div>
      )}

      <Controller
        name="amountKobo"
        control={control}
        render={({ field }) => (
          <MoneyInput
            label="Amount"
            valueKobo={field.value}
            onValueChange={field.onChange}
            error={errors.amountKobo?.message}
            helper={`Minimum ${formatNaira(10_000)}`}
          />
        )}
      />

      <div>
        <Input
          label="Narration (optional)"
          placeholder="What's this for?"
          maxLength={MAX_NARRATION_LENGTH}
          error={errors.narration?.message}
          {...register('narration')}
        />
        <p className="mt-1 text-right text-xs text-text-muted" aria-live="polite">
          {narration.length}/{MAX_NARRATION_LENGTH}
        </p>
      </div>

      {amount !== null && (
        <dl className="space-y-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm" aria-live="polite">
          <div className="flex justify-between">
            <dt className="text-text-secondary">Fee</dt>
            <dd className="money font-semibold text-text">{formatNaira(fee)}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-1">
            <dt className="font-semibold text-text">Total to be debited</dt>
            <dd className={`money font-bold ${totalExceedsBalance ? 'text-danger' : 'text-text'}`}>
              {total !== null ? formatNaira(total) : '—'}
            </dd>
          </div>
          {totalExceedsBalance && (
            <p role="alert" className="pt-1 text-xs font-medium text-danger">
              Total exceeds your balance once the fee is added. Reduce the amount.
            </p>
          )}
        </dl>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={totalExceedsBalance}>
        Review transfer
      </Button>
    </form>
  );
}
