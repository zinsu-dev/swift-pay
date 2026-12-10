import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Modal } from '@/components/ui';
import { flagReasonSchema, type FlagReasonValues } from '../validation';
import { formatNaira } from '@/lib/money';
import type { AdminTransaction } from '@/types';

export interface FlagDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The transaction about to be flagged. */
  transaction: AdminTransaction | null;
  submitting: boolean;
  serverError: string | null;
  onConfirm: (reason: string) => void;
}

/**
 * Flag confirmation with a mandatory written reason.
 * The confirm button stays disabled until a valid reason is typed.
 */
export function FlagDialog({ open, onOpenChange, transaction, submitting, serverError, onConfirm }: FlagDialogProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<FlagReasonValues>({
    resolver: zodResolver(flagReasonSchema),
    mode: 'onChange',
    defaultValues: { reason: '' },
  });

  const close = (next: boolean): void => {
    if (!next) reset();
    onOpenChange(next);
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!submitting) close(next);
      }}
      title="Flag this transaction?"
      description={
        transaction
          ? `${transaction.reference} · ${formatNaira(transaction.amount)} will be marked for review.`
          : undefined
      }
    >
      <form
        onSubmit={handleSubmit((values) => onConfirm(values.reason))}
        noValidate
        className="space-y-4"
      >
        <div>
          <label htmlFor="flag-reason" className="mb-1.5 block text-sm font-semibold text-text">
            Reason for flagging <span aria-hidden className="text-danger">*</span>
          </label>
          <textarea
            id="flag-reason"
            rows={3}
            maxLength={200}
            placeholder="e.g. Amount far above customer profile"
            aria-invalid={Boolean(errors.reason)}
            aria-describedby={errors.reason ? 'flag-reason-error' : 'flag-reason-hint'}
            disabled={submitting}
            {...register('reason')}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-muted focus:border-brand focus:outline-none disabled:opacity-50"
          />
          <p id="flag-reason-hint" className="mt-1 text-xs text-text-secondary">
            Required, 10–200 characters. Recorded with your name.
          </p>
          {errors.reason && (
            <p id="flag-reason-error" role="alert" className="mt-1 text-xs font-medium text-danger">
              {errors.reason.message}
            </p>
          )}
        </div>
        {serverError && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
            {serverError}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => close(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={submitting} disabled={!isValid}>
            Flag transaction
          </Button>
        </div>
      </form>
    </Modal>
  );
}
