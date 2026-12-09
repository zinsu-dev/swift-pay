export interface SplashProps {
  label?: string;
}

/** Full-screen loading splash shown while the session is being restored. */
export function Splash({ label = 'Loading SwiftPay…' }: SplashProps): React.JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background" role="status" aria-label={label}>
      <div className="flex flex-col items-center gap-3">
        <span
          aria-hidden
          className="size-10 animate-spin rounded-full border-[3px] border-border border-t-brand"
        />
        <p className="text-sm font-medium text-text-secondary">{label}</p>
      </div>
    </main>
  );
}
