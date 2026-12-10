import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import { freezeReasonSchema, type FreezeReasonValues } from '../validation';
import { formatNaira } from '@/lib/money';
import type { AdminUser } from '@/types';

export interface FreezeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The user about to be frozen. */
  user: AdminUser | null;
  submitting: boolean;
  serverError: string | null;
  onConfirm: (reason: string) => void;
}

/**
 * Destructive freeze confirmation with a mandatory written reason.
 * The confirm button stays disabled until a valid reason is typed.
 */
export function FreezeDialog({ open, onOpenChange, user, submitting, serverError, onConfirm }: FreezeDialogProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm<FreezeReasonValues>({
    resolver: zodResolver(freezeReasonSchema),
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
      title="Freeze this account?"
      description={
        user
          ? `${user.name} (${user.email}) will be unable to send or withdraw until unfrozen. Their ${formatNaira(user.walletBalance)} balance stays intact.`
          : undefined
      }
    >
      <form
        onSubmit={handleSubmit((values) => onConfirm(values.reason))}
        noValidate
        className="space-y-4"
      >
        <div>
          <label htmlFor="freeze-reason" className="mb-1.5 block text-sm font-semibold text-text">
            Reason for freezing <span aria-hidden className="text-danger">*</span>
          </label>
          <textarea
            id="freeze-reason"
            rows={3}
            maxLength={200}
            placeholder="e.g. Suspected account takeover — customer confirmed unknown device"
            aria-invalid={Boolean(errors.reason)}
            aria-describedby={errors.reason ? 'freeze-reason-error' : 'freeze-reason-hint'}
            disabled={submitting}
            {...register('reason')}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-muted focus:border-brand focus:outline-none disabled:opacity-50"
          />
          <p id="freeze-reason-hint" className="mt-1 text-xs text-text-secondary">
            Required, 10–200 characters. Recorded in the audit trail with your name.
          </p>
          {errors.reason && (
            <p id="freeze-reason-error" role="alert" className="mt-1 text-xs font-medium text-danger">
              {errors.reason.message}
            </p>
          )}
        </div>
        {serverError && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
            {serverError}
          </p>
        )}
        <div className="flex items-center gap-2 rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          <AlertTriangle aria-hidden size={16} className="shrink-0" />
          This action takes effect immediately.
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => close(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={submitting} disabled={!isValid}>
            Freeze account
          </Button>
        </div>
      </form>
    </Modal>
  );
}
