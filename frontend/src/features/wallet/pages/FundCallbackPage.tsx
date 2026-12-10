import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { Button, ErrorState, StatusBadge, useToast } from '@/components/ui';
import { formatDateTime } from '@/lib/date';
import { formatNaira } from '@/lib/money';
import { useWallet } from '../hooks';
import { useFundingStatus } from '../fundingHooks';
import { clearPendingFundingRef, parseFundingReference, readPendingFundingRef } from '../fundingReference';

type CallbackState = 'invalid' | 'verifying' | 'success' | 'failed' | 'processing' | 'not-found' | 'error';

const STATE_TITLES: Record<CallbackState, string> = {
  invalid: 'Missing payment reference',
  verifying: 'Confirming your payment',
  success: 'Payment confirmed',
  failed: 'Payment failed',
  processing: 'Still confirming your payment',
  'not-found': 'Payment not found',
  error: 'Something went wrong',
};

function isNotFoundError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  // getTransaction throws through the Section 3 client, which normalizes
  // failures into ApiError ({ code }) — but check the raw shape too.
  const candidate = error as { code?: unknown; response?: { data?: { code?: unknown } } };
  return candidate.code === 'NOT_FOUND' || candidate.response?.data?.code === 'NOT_FOUND';
}

/**
 * Paystack return landing: /fund/callback?reference=... (or ?trxref=, or
 * the sessionStorage fallback). The redirect is NEVER proof of payment —
 * every state below comes from the backend-reported transaction status,
 * re-fetched here. Query params are stripped after the first read.
 */
export function FundCallbackPage(): React.JSX.Element {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  const [initialSearch] = useState(() => searchParams.toString());
  const [sessionRef] = useState<string | null>(() => readPendingFundingRef());
  const reference = parseFundingReference(initialSearch, sessionRef);

  // Strip query params after the first read so refresh/share can't retrigger anything.
  useEffect(() => {
    if (location.search !== '') navigate(location.pathname, { replace: true });
    // Run once: the reference is already captured above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const funding = useFundingStatus(reference);
  const wallet = useWallet();
  const data = funding.query.data;

  // A final backend status settles the attempt: drop the stored reference.
  useEffect(() => {
    if (data && data.status !== 'pending') clearPendingFundingRef();
  }, [data]);

  let uiState: CallbackState = 'verifying';
  if (reference === null) uiState = 'invalid';
  else if (funding.query.isPending) uiState = 'verifying';
  else if (funding.query.isError) uiState = isNotFoundError(funding.query.error) ? 'not-found' : 'error';
  else if (data) {
    if (data.status === 'success') uiState = 'success';
    else if (data.status === 'failed') uiState = 'failed';
    else if (funding.timedOut) uiState = 'processing';
    else uiState = 'verifying';
  }

  useEffect(() => {
    headingRef.current?.focus();
  }, [uiState]);

  // Dynamic title: keep the tab in sync with the verification outcome.
  useDocumentTitle(STATE_TITLES[uiState]);

  const copyReference = async (): Promise<void> => {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      success({ title: 'Reference copied' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      error({ title: 'Copy failed', description: 'Long-press the reference to copy it manually.' });
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-extrabold text-text focus:outline-none">
        {STATE_TITLES[uiState]}
      </h2>
      <p aria-live="polite" className="sr-only">
        {STATE_TITLES[uiState]}
        {uiState === 'success' && data ? `: ${formatNaira(data.amount)} credited.` : ''}
        {uiState === 'failed' && data?.failureReason ? `: ${data.failureReason}` : ''}
      </p>

      {uiState === 'invalid' && (
        <div className="rounded-xl border border-border bg-surface p-6 text-center">
          <p className="text-sm text-text-secondary">
            We couldn&apos;t find a payment reference in this link. If you just paid, your wallet will update automatically once
            the bank confirms it.
          </p>
          <Link to="/fund" className="mt-4 block">
            <Button className="w-full">Back to fund wallet</Button>
          </Link>
        </div>
      )}

      {uiState === 'verifying' && (
        <div role="status" aria-label="Confirming payment" className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface px-6 py-10 text-center">
          <span aria-hidden className="size-10 animate-spin rounded-full border-[3px] border-border border-t-brand" />
          <p className="text-base font-bold text-text">Confirming your payment…</p>
          <p className="text-sm text-text-secondary">
            This usually takes a few seconds. Checking with the bank{funding.attempts > 0 ? ` (check ${funding.attempts})` : ''}…
          </p>
        </div>
      )}

      {uiState === 'success' && data && (
        <div className="space-y-4 text-center">
          <span aria-hidden className="animate-check-pop mx-auto flex size-16 items-center justify-center rounded-full bg-success/10">
            <Check size={32} className="text-success" strokeWidth={3} />
          </span>
          <div>
            <p className="money mt-1 text-3xl font-extrabold tracking-tight text-text">{formatNaira(data.amount)}</p>
            <p className="mt-1 text-sm text-text-secondary">has been added to your wallet</p>
            <div className="mt-2 flex justify-center">
              <StatusBadge status="success" />
            </div>
          </div>
          <dl className="space-y-1 rounded-xl border border-border bg-surface px-4 py-3 text-left text-sm">
            <div className="flex items-center justify-between gap-4 py-1">
              <dt className="text-text-muted">Reference</dt>
              <dd className="flex items-center gap-1 font-semibold text-text">
                <span className="break-all">{data.reference}</span>
                <button
                  type="button"
                  onClick={() => void copyReference()}
                  aria-label="Copy reference"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-secondary hover:bg-brand-soft hover:text-text"
                >
                  {copied ? <Check aria-hidden size={16} className="text-success" /> : <Copy aria-hidden size={16} />}
                </button>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-1">
              <dt className="text-text-muted">Date &amp; time</dt>
              <dd className="text-right font-medium text-text">{formatDateTime(data.createdAt)}</dd>
            </div>
            {wallet.data && (
              <div className="flex items-center justify-between gap-4 border-t border-border py-1 pt-2">
                <dt className="font-semibold text-text">New balance</dt>
                <dd className="money text-right font-extrabold text-text">{formatNaira(wallet.data.balance)}</dd>
              </div>
            )}
          </dl>
          <div className="no-print grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => navigate('/dashboard')}>
              Go to dashboard
            </Button>
            <Button variant="secondary" onClick={() => navigate('/fund')}>
              Fund again
            </Button>
          </div>
          <Link to={`/transactions/${data.reference}`} className="no-print block">
            <Button variant="ghost" className="w-full">
              View transaction
            </Button>
          </Link>
        </div>
      )}

      {uiState === 'failed' && data && (
        <div role="alert" className="flex flex-col items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-6 py-8 text-center">
          <p className="text-base font-bold text-text">Payment failed</p>
          <p className="max-w-xs text-sm text-text-secondary">
            {data.failureReason ?? 'The payment did not go through. You were not charged.'}
          </p>
          <div className="mt-2 flex w-full flex-col gap-2">
            <Button onClick={() => navigate('/fund')}>Try again</Button>
            <Button variant="secondary" disabled title="In-app support chat is coming soon">
              Contact support
            </Button>
          </div>
        </div>
      )}

      {uiState === 'processing' && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-surface px-6 py-8 text-center">
          <p className="text-base font-bold text-text">Your payment is still being confirmed</p>
          <p className="max-w-xs text-sm text-text-secondary">
            You can safely leave this page. Your balance will update automatically once confirmed. Please do not pay again.
          </p>
          <div className="mt-2 flex w-full flex-col gap-2">
            <Button variant="secondary" onClick={funding.restart}>
              Check again
            </Button>
            <Button variant="ghost" onClick={() => navigate('/transactions')}>
              View transactions
            </Button>
            <Button variant="ghost" onClick={() => navigate('/dashboard')}>
              Go to dashboard
            </Button>
          </div>
        </div>
      )}

      {uiState === 'not-found' && (
        <div className="rounded-xl border border-border bg-surface p-6 text-center">
          <p className="text-base font-bold text-text">Payment not found</p>
          <p className="mt-1 text-sm text-text-secondary">
            We couldn&apos;t find this payment. If you just paid, wait a moment — or start again from fund wallet.
          </p>
          <Link to="/fund" className="mt-4 block">
            <Button className="w-full">Back to fund wallet</Button>
          </Link>
        </div>
      )}

      {uiState === 'error' && (
        <ErrorState
          title="Couldn't confirm payment"
          hint="Check your connection and try again."
          retryLabel="Check again"
          onRetry={funding.restart}
        />
      )}
    </div>
  );
}
