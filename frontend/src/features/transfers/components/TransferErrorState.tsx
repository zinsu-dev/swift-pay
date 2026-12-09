import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';
import type { TransferErrorCode } from '@/types';

export interface TransferErrorActions {
  onFundWallet: () => void;
  onEditAmount: () => void;
  onEditRecipient: () => void;
  onRetryPin: () => void;
  onRetry: () => void;
  retrying: boolean;
  onCheckStatus: () => void;
  checkingStatus: boolean;
  statusChecked: boolean;
  recentCount: number | null;
}

export interface TransferErrorStateProps {
  code: string;
  message: string;
  actions: TransferErrorActions;
}

interface Copy {
  title: string;
  hint: string;
}

/** Friendly copy per failure — only retryable failures offer a retry. */
function copyFor(code: string, fallback: string): Copy {
  switch (code as TransferErrorCode) {
    case 'INSUFFICIENT_FUNDS':
      return { title: 'Not enough funds', hint: 'Your balance is too low for this transfer. Top up and try again.' };
    case 'ACCOUNT_FROZEN':
      return { title: "Recipient account frozen", hint: 'This account cannot receive money right now. Contact support to resolve it — do not retry.' };
    case 'RECIPIENT_NOT_FOUND':
      return { title: 'Recipient not found', hint: 'Double-check the details and choose the recipient again.' };
    case 'SELF_TRANSFER':
      return { title: "Can't pay yourself", hint: 'Choose a different recipient to continue.' };
    case 'LIMIT_EXCEEDED':
      return { title: 'Over the transfer limit', hint: 'This amount exceeds the single-transfer limit of ₦200,000.00. Lower the amount.' };
    case 'INVALID_PIN':
      return { title: 'Wrong PIN', hint: 'That PIN is incorrect. Try again carefully.' };
    case 'RATE_LIMITED':
      return { title: 'Too many attempts', hint: 'Wait a minute, then retry. Nothing was debited.' };
    case 'NETWORK_ERROR':
      return { title: 'Connection lost', hint: 'We could not reach the server. Check the transfer status before retrying so you never pay twice.' };
    default:
      return { title: 'Transfer failed', hint: fallback || 'Something went wrong. Nothing was debited.' };
  }
}

/**
 * Error screen with exactly one correct action per failure code.
 * NETWORK_ERROR gates the retry behind a status check on the same key.
 */
export function TransferErrorState({ code, message, actions }: TransferErrorStateProps): React.JSX.Element {
  const navigate = useNavigate();
  const copy = copyFor(code, message);
  const typedCode = code as TransferErrorCode;
  const showRetry =
    typedCode === 'RATE_LIMITED' ||
    (typedCode === 'NETWORK_ERROR' && actions.statusChecked);

  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-6 py-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-danger/10">
        <AlertTriangle aria-hidden size={24} className="text-danger" />
      </span>
      <p className="text-base font-bold text-text">{copy.title}</p>
      <p className="max-w-xs text-sm text-text-secondary">{copy.hint}</p>

      <div className="mt-2 flex w-full flex-col gap-2">
        {typedCode === 'INSUFFICIENT_FUNDS' && (
          <Button onClick={actions.onFundWallet}>Fund wallet</Button>
        )}
        {typedCode === 'LIMIT_EXCEEDED' && (
          <Button onClick={actions.onEditAmount}>Edit amount</Button>
        )}
        {(typedCode === 'RECIPIENT_NOT_FOUND' || typedCode === 'SELF_TRANSFER') && (
          <Button onClick={actions.onEditRecipient}>Choose recipient</Button>
        )}
        {typedCode === 'INVALID_PIN' && (
          <Button onClick={actions.onRetryPin}>Retry PIN</Button>
        )}
        {typedCode === 'NETWORK_ERROR' && !actions.statusChecked && (
          <Button onClick={actions.onCheckStatus} loading={actions.checkingStatus}>
            Check status
          </Button>
        )}
        {showRetry && (
          <Button onClick={actions.onRetry} loading={actions.retrying}>
            Retry transfer
          </Button>
        )}
        {actions.statusChecked && actions.recentCount !== null && (
          <p className="text-xs text-text-secondary" aria-live="polite">
            Checked your recent activity ({actions.recentCount} transfers). Safe to retry — the same transfer won&apos;t be sent twice.
          </p>
        )}
        <Button variant="ghost" onClick={() => navigate('/dashboard')}>
          Back to dashboard
        </Button>
      </div>
    </div>
  );
}
