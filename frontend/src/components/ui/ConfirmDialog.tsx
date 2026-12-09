import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Danger styling on the confirm button + warning icon. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
}

/**
 * ConfirmDialog — explicit confirm for irreversible actions.
 * @example <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete wallet?" message="…" destructive onConfirm={remove} />
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
}: ConfirmDialogProps): React.JSX.Element {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        {destructive && (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10">
            <AlertTriangle aria-hidden size={20} className="text-danger" />
          </span>
        )}
        <p className="text-sm text-text-secondary">{message}</p>
      </div>
    </Modal>
  );
}
