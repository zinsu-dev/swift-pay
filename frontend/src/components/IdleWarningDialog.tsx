import { Button, Modal } from '@/components/ui';

export interface IdleWarningDialogProps {
  open: boolean;
  secondsLeft: number;
  onStaySignedIn: () => void;
  onLogOut: () => void;
  busy: boolean;
}

/** "You'll be logged out soon" — explicit choice, 44px targets, live countdown. */
export function IdleWarningDialog({ open, secondsLeft, onStaySignedIn, onLogOut, busy }: IdleWarningDialogProps): React.JSX.Element {
  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) onStaySignedIn();
      }}
      title="Still there?"
      description="For your security you'll be logged out soon due to inactivity."
      footer={
        <>
          <Button variant="secondary" onClick={onLogOut} disabled={busy}>
            Log out now
          </Button>
          <Button onClick={onStaySignedIn} disabled={busy} autoFocus>
            Stay signed in
          </Button>
        </>
      }
    >
      <p className="text-sm text-text-secondary" role="status" aria-live="polite">
        Logging out in {secondsLeft} second{secondsLeft === 1 ? '' : 's'} unless you stay signed in.
      </p>
    </Modal>
  );
}
