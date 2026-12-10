import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, useToast } from '@/components/ui';
import { queryClient } from '@/app/queryClient';
import { getRecipient } from '@/lib/api/transfers';
import { getRecentTransactions } from '@/lib/api/wallet';
import { previewTransferFee } from '@/lib/fees';
import { formatNaira } from '@/lib/money';
import { useAuth } from '@/features/auth/useAuth';
import { useWallet } from '@/features/wallet/hooks';
import { REQUIRE_PIN } from '../config';
import { useCreateTransfer, useRecipientSearch } from '../hooks';
import { useSendFlow, type SendStep } from '../useSendFlow';
import { AmountStep } from '../components/AmountStep';
import { ConfirmStep } from '../components/ConfirmStep';
import { PinStep } from '../components/PinStep';
import { RecipientStep } from '../components/RecipientStep';
import { SubmittingState } from '../components/SubmittingState';
import { SuccessReceipt } from '../components/SuccessReceipt';
import { TransferErrorState } from '../components/TransferErrorState';
import type { ApiError } from '@/types';

const STEP_TITLES: Record<SendStep, string> = {
  recipient: 'Who are you sending to?',
  amount: 'How much are you sending?',
  confirm: 'Confirm your transfer',
  pin: 'Enter your transaction PIN',
  submitting: 'Sending your transfer',
  success: 'Transfer sent',
  error: 'Transfer failed',
};

const PREFILL_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Send-money flow: recipient → amount → confirm → (PIN) → receipt.
 * One idempotency key per attempt, no auto-retries, nothing sensitive
 * persisted. Warns before leaving mid-flow once an amount is entered.
 */
export function SendMoneyPage(): React.JSX.Element {
  useDocumentTitle('Send money');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { success } = useToast();
  const { user } = useAuth();
  const flow = useSendFlow();
  const { state } = flow;
  const wallet = useWallet();
  const createTransfer = useCreateTransfer();

  const [search, setSearch] = useState('');
  const recipientSearch = useRecipientSearch(search);

  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusCheck, setStatusCheck] = useState<{ checked: boolean; count: number | null }>({ checked: false, count: null });

  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [state.step]);

  // /send?to=<recipientId> prefill — validated, ignored when invalid/unknown.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current) return;
    prefilled.current = true;
    const to = params.get('to');
    if (!to || !PREFILL_PATTERN.test(to)) return;
    getRecipient(to)
      .then((recipient) => flow.selectRecipient(recipient))
      .catch(() => {});
    // selectRecipient is dispatch-stable; run once by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = state.amountKobo !== null && state.step !== 'success';
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const feeKobo = state.amountKobo === null ? 0 : previewTransferFee(state.amountKobo);
  const totalKobo = state.amountKobo === null ? null : state.amountKobo + feeKobo;
  const balanceKobo = wallet.data?.balance ?? null;
  const totalExceedsBalance = totalKobo !== null && balanceKobo !== null && totalKobo > balanceKobo;

  const selectRecipient = (recipient: Parameters<typeof flow.selectRecipient>[0]): void => {
    flow.selectRecipient(recipient);
    if (user && recipient.id === user.id) {
      // Blocked: stay on the recipient step so the self-transfer alert shows.
      flow.goToStep('recipient');
    }
  };

  const doSubmit = (pin?: string): void => {
    if (!state.recipient || state.amountKobo === null) return;
    if (totalExceedsBalance) {
      flow.fail({ code: 'INSUFFICIENT_FUNDS', message: 'Insufficient funds for this transfer.' });
      return;
    }
    if (!flow.beginSubmit()) return;
    setStatusCheck({ checked: false, count: null });
    createTransfer.mutate(
      {
        payload: {
          recipientId: state.recipient.id,
          amount: state.amountKobo,
          ...(state.narration !== '' ? { narration: state.narration } : {}),
          ...(pin !== undefined ? { pin } : {}),
        },
        idempotencyKey: state.idempotencyKey,
      },
      {
        onSuccess: (result) => {
          flow.succeed(result);
          success({ title: 'Transfer sent', description: formatNaira(result.amount) });
        },
        onError: (apiError: ApiError) => {
          flow.fail(apiError);
        },
      },
    );
  };

  const handleConfirm = (): void => {
    if (REQUIRE_PIN) flow.goToStep('pin');
    else doSubmit();
  };

  const handlePinSubmit = (): void => {
    if (state.pin.length !== 4 || state.pinLockedUntil !== null) return;
    doSubmit(state.pin);
  };

  const handleCheckStatus = async (): Promise<void> => {
    setCheckingStatus(true);
    try {
      const recent = await queryClient.fetchQuery({
        queryKey: ['transactions', 'send-check'],
        queryFn: () => getRecentTransactions(5),
      });
      setStatusCheck({ checked: true, count: recent.length });
    } catch {
      setStatusCheck({ checked: true, count: null });
    } finally {
      setCheckingStatus(false);
    }
  };

  const retrySameKey = (): void => {
    doSubmit(state.pin === '' ? undefined : state.pin);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Send money" description="Fast transfers to anyone on SwiftPay." />
      <p aria-live="polite" className="sr-only">
        {STEP_TITLES[state.step]}
        {state.step === 'error' && state.error ? `: ${state.error.message}` : ''}
      </p>

      {state.step !== 'confirm' && state.step !== 'success' && (
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-bold text-text focus:outline-none">
          {STEP_TITLES[state.step]}
        </h2>
      )}

      {state.step === 'recipient' && (
        <RecipientStep
          search={search}
          onSearchChange={setSearch}
          results={recipientSearch.data}
          searching={recipientSearch.isFetching}
          searchError={recipientSearch.isError}
          onRetrySearch={() => recipientSearch.refetch()}
          selected={state.recipient}
          onSelect={selectRecipient}
          onClear={flow.clearRecipient}
          selfId={user?.id ?? null}
        />
      )}

      {state.step === 'amount' && (
        <div className="space-y-3">
          <AmountStep
            balanceKobo={balanceKobo}
            balanceLoading={wallet.isPending}
            balanceError={wallet.isError}
            onRetryBalance={() => wallet.refetch()}
            initialAmount={state.amountKobo}
            initialNarration={state.narration}
            onContinue={(amountKobo, narration) => flow.setAmount(amountKobo, narration)}
          />
          <Button variant="ghost" onClick={flow.goBack} className="w-full">
            Back
          </Button>
        </div>
      )}

      {state.step === 'pin' && state.recipient && (
        <PinStep
          value={state.pin}
          onChange={flow.setPin}
          onSubmit={handlePinSubmit}
          error={state.error?.code === 'INVALID_PIN' ? state.error.message : undefined}
          submitting={createTransfer.isPending}
          attempts={state.pinAttempts}
          lockedUntil={state.pinLockedUntil}
          onBack={flow.goBack}
        />
      )}

      {state.step === 'submitting' && <SubmittingState startedAt={state.submittedAt} />}

      {state.step === 'success' && state.result && (
        <SuccessReceipt result={state.result} onSendAnother={flow.reset} />
      )}

      {state.step === 'error' && state.error && (
        <div className="space-y-3">
          <TransferErrorState
            code={state.error.code}
            message={state.error.message}
            actions={{
              onFundWallet: () => navigate('/fund'),
              onEditAmount: () => flow.goToStep('amount'),
              onEditRecipient: () => flow.goToStep('recipient'),
              onRetryPin: () => flow.goToStep('pin'),
              onRetry: retrySameKey,
              retrying: createTransfer.isPending,
              onCheckStatus: () => void handleCheckStatus(),
              checkingStatus,
              statusChecked: statusCheck.checked,
              recentCount: statusCheck.count,
            }}
          />
          <Button variant="ghost" onClick={flow.goBack} className="w-full">
            Back
          </Button>
        </div>
      )}

      <ConfirmStep
        open={state.step === 'confirm' && state.recipient !== null && state.amountKobo !== null}
        recipient={state.recipient ?? { id: '', name: '', maskedEmail: '' }}
        amountKobo={state.amountKobo ?? 0}
        feeKobo={feeKobo}
        totalKobo={totalKobo ?? 0}
        narration={state.narration}
        confirming={createTransfer.isPending}
        onEdit={flow.goBack}
        onConfirm={handleConfirm}
        onClose={flow.goBack}
      />
    </div>
  );
}
