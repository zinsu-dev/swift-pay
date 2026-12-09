import { type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}

/**
 * Drawer — bottom sheet on mobile, right side panel on desktop.
 * Radix Dialog gives focus trap + Esc for free.
 * @example <Drawer open={open} onOpenChange={setOpen} title="Transaction details">…</Drawer>
 */
export function Drawer({ open, onOpenChange, title, description, children }: DrawerProps): React.JSX.Element {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-text/40 print:hidden" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[88vh] overflow-y-auto rounded-t-xl border-t border-border bg-surface p-5 md:inset-y-0 md:left-auto md:right-0 md:top-0 md:h-full md:max-h-none md:w-[420px] md:rounded-none md:border-l md:border-t-0 md:p-6">
          <div aria-hidden className="mx-auto mb-4 h-1 w-10 rounded-full bg-border md:hidden" />
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-bold text-text">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-sm text-text-secondary">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              aria-label="Close panel"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-brand-soft hover:text-text"
            >
              <X aria-hidden size={20} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
