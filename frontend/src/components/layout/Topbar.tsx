import { getGreeting } from '@/lib/greeting';
import { useAuth } from '@/features/auth/useAuth';
import { Avatar } from '@/components/ui';

/** Mobile topbar (< md): app name, greeting, avatar. */
export function Topbar(): React.JSX.Element {
  const { user } = useAuth();
  const firstName = user?.name.trim().split(/\s+/)[0] ?? 'there';

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface/90 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
      <div className="flex min-h-[60px] items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2">
          <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-brand text-base font-extrabold text-brand-foreground">
            S
          </span>
          <div>
            <p className="text-sm font-extrabold text-text">SwiftPay</p>
            <p className="text-xs text-text-muted">
              {getGreeting()}, {firstName}
            </p>
          </div>
        </div>
        <Avatar name={user?.name ?? 'Wallet user'} size="sm" />
      </div>
    </header>
  );
}
