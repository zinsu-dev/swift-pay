import { toast, Toaster as SonnerToaster } from 'sonner';

export interface ToastOptions {
  title: string;
  description?: string;
}

export interface ToastApi {
  success: (options: ToastOptions) => void;
  error: (options: ToastOptions) => void;
  info: (options: ToastOptions) => void;
}

const toastApi: ToastApi = {
  success: ({ title, description }) => {
    toast.success(title, { description });
  },
  error: ({ title, description }) => {
    toast.error(title, { description });
  },
  info: ({ title, description }) => {
    toast(title, { description });
  },
};

/**
 * useToast — success / error / info toasts. Pair with <Toaster /> in providers.
 * @example const { success } = useToast(); success({ title: 'Transfer sent' });
 */
export function useToast(): ToastApi {
  return toastApi;
}

/** Toaster — mount once in app/providers.tsx. Token-styled, bottom-center. */
export function Toaster(): React.JSX.Element {
  return (
    <SonnerToaster
      position="bottom-center"
      toastOptions={{
        style: {
          background: 'var(--surface)',
          color: 'var(--text)',
          border: '1px solid var(--border)',
        },
      }}
    />
  );
}
