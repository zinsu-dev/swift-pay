import { Button, Modal } from '@/components/ui';
import { formatNaira } from '@/lib/money';
import type { Recipient } from '@/types';

export interface ConfirmStepProps {
  open: boolean;
  recipient: Recipient;
  amountKobo: number;
  feeKobo: number;
  totalKobo: number;
  narration: string;
  confirming: boolean;
  onEdit: () => void;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Step 3 — summary inside the ConfirmDialog pattern. While confirming,
 * both buttons lock so double-clicks and Enter repeats cannot resend.
 */
export function ConfirmStep({
  open,
  recipient,
  amountKobo,
  feeKobo,
  totalKobo,
  narration,
  confirming,
  onEdit,
  onConfirm,
  onClose,
}: ConfirmStepProps): React.JSX.Element {
  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next && !confirming) onClose();
      }}
      title="Confirm transfer"
      description="Check the details — transfers can't be reversed."
      footer={
        <>
          <Button variant="secondary" onClick={onEdit} disabled={confirming}>
            Edit
          </Button>
          <Button onClick={onConfirm} loading={confirming} aria-label="Confirm and send">
            Confirm and send
          </Button>
        </>
      }
    >
      <dl className="space-y-2 rounded-xl bg-brand-soft p-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-text-secondary">To</dt>
          <dd className="text-right font-bold text-text">{recipient.name}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-text-secondary">Amount</dt>
          <dd className="money text-right font-bold text-text">{formatNaira(amountKobo)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-text-secondary">Fee</dt>
          <dd className="money text-right font-semibold text-text">{formatNaira(feeKobo)}</dd>
        </div>
        {narration !== '' && (
          <div className="flex justify-between gap-4">
            <dt className="text-text-secondary">Narration</dt>
            <dd className="min-w-0 text-right font-medium text-text">{narration}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t border-border pt-2">
          <dt className="font-semibold text-text">Total to be debited</dt>
          <dd className="money text-right text-base font-extrabold text-text">{formatNaira(totalKobo)}</dd>
        </div>
      </dl>
    </Modal>
  );
}
