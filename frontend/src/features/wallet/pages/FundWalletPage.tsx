import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ErrorState, MoneyInput, Skeleton } from '@/components/ui';
import { newIdempotencyKey } from '@/lib/idempotency';
import { formatNaira } from '@/lib/money';
import { MAX_FUND_KOBO, MIN_FUND_KOBO, previewFundingFee, QUICK_FUND_AMOUNTS_KOBO } from '@/lib/fees';
import { useWallet } from '../hooks';
import { useInitializeFunding } from '../fundingHooks';
import { createFundAmountSchema, type FundAmountValues } from '../fundingValidation';

/**
 * Fund wallet: pick an amount, preview the fee, redirect to Paystack.
 * One idempotency key per attempt; changing the amount mints a new one,
 * retrying reuses it. Nothing sensitive is stored anywhere.
 */
export function FundWalletPage(): React.JSX.Element {
  useDocumentTitle('Fund wallet');
  const wallet = useWallet();
  const initialize = useInitializeFunding();
  const [idempotencyKey, setIdempotencyKey] = useState(() => newIdempotencyKey());
  const testMode = import.meta.env.VITE_PAYSTACK_TEST_MODE === 'true';

  const schema = useMemo(() => createFundAmountSchema(), []);
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FundAmountValues>({
    // The schema accepts unknown input and outputs a validated integer;
    // the cast bridges RHF's nullable field type to the schema output.
    resolver: zodResolver(schema) as Resolver<FundAmountValues>,
    defaultValues: { amountKobo: null },
  });

  const amount = watch('amountKobo');
  const prevAmount = useRef<number | null>(amount);
  useEffect(() => {
    if (amount !== prevAmount.current) {
      prevAmount.current = amount;
      setIdempotencyKey(newIdempotencyKey());
    }
  }, [amount]);

  const fee = amount === null ? 0 : previewFundingFee(amount);
  const total = amount === null ? null : amount + fee;

  const onSubmit = (values: { amountKobo: number }): void => {
    initialize.mutate(
      { payload: { amount: values.amountKobo }, idempotencyKey },
      { onError: () => {} },
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Fund wallet" description="Top up instantly with your card or bank transfer." />

      {testMode && (
        <p role="note" className="rounded-xl border border-info/30 bg-info/10 px-4 py-3 text-sm font-medium text-text">
          Test mode — no real money moves. Use any test card on the Paystack page.
        </p>
      )}

      {wallet.isPending ? (
        <div role="status" aria-label="Loading balance" className="space-y-2">
          <Skeleton variant="line" className="h-11" />
          <Skeleton variant="line" className="h-11" />
        </div>
      ) : wallet.isError ? (
        <ErrorState title="Couldn't load balance" hint="We need your balance to confirm funding." onRetry={() => wallet.refetch()} />
      ) : (
        <form
          onSubmit={handleSubmit((values) => {
            if (values.amountKobo === null) return;
            onSubmit({ amountKobo: values.amountKobo });
          })}
          noValidate
          className="space-y-4"
        >
          <div className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-text-secondary">
            Current balance <span className="money font-bold text-text">{formatNaira(wallet.data.balance)}</span>
          </div>

          <Controller
            name="amountKobo"
            control={control}
            render={({ field }) => (
              <MoneyInput
                label="Amount"
                valueKobo={field.value}
                onValueChange={field.onChange}
                error={errors.amountKobo?.message}
                helper={`Between ${formatNaira(MIN_FUND_KOBO)} and ${formatNaira(MAX_FUND_KOBO)}`}
              />
            )}
          />

          <div>
            <p id="quick-amounts-label" className="mb-1.5 text-sm font-semibold text-text">
              Quick amounts
            </p>
            <div role="group" aria-labelledby="quick-amounts-label" className="grid grid-cols-4 gap-2">
              {QUICK_FUND_AMOUNTS_KOBO.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setValue('amountKobo', quick, { shouldValidate: true })}
                  aria-pressed={amount === quick}
                  className="min-h-[44px] rounded-md border border-border bg-surface px-2 text-sm font-semibold text-text transition-colors hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft"
                >
                  <span className="money">₦{(quick / 100).toLocaleString('en-NG')}</span>
                </button>
              ))}
            </div>
          </div>

          {amount !== null && (
            <dl className="space-y-1 rounded-xl border border-border bg-surface px-4 py-3 text-sm" aria-live="polite">
              <div className="flex justify-between">
                <dt className="text-text-secondary">Fee</dt>
                <dd className="money font-semibold text-text">{formatNaira(fee)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-1">
                <dt className="font-semibold text-text">You will be charged</dt>
                <dd className="money font-extrabold text-text">{total !== null ? formatNaira(total) : '—'}</dd>
              </div>
            </dl>
          )}

          <p className="flex items-start gap-2 text-sm text-text-secondary">
            <Info aria-hidden size={16} className="mt-0.5 shrink-0" />
            You&apos;ll be redirected to Paystack to complete payment securely. We never see your card details.
          </p>

          {initialize.isError && !initialize.isPending && (
            <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
              {initialize.error?.message ?? 'Could not start funding. Try again.'}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" loading={initialize.isPending}>
            {initialize.isPending ? 'Redirecting to Paystack…' : 'Continue to Paystack'}
          </Button>
        </form>
      )}
    </div>
  );
}
