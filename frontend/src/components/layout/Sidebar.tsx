import { NavLink } from 'react-router-dom';
import { LogOut, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/features/auth/useAuth';
import { useLogout } from '@/features/auth/useLogout';
import { Avatar } from '@/components/ui';
import { prefetchRoute } from '@/app/prefetch';
import { visibleNavItems } from './nav';
import { cn } from '@/lib/cn';

/** Desktop sidebar (md and up): logo, data-driven links, user card. */
export function Sidebar(): React.JSX.Element {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const { mutate: logout } = useLogout();
  const dark = theme === 'dark';

  return (
    <aside aria-label="Primary" className="hidden w-60 shrink-0 flex-col gap-1 border-r border-border bg-surface p-4 md:flex">
      <div className="mb-4 flex items-center gap-2 px-2">
        <span aria-hidden className="flex size-9 items-center justify-center rounded-xl bg-brand text-lg font-extrabold text-brand-foreground">
          S
        </span>
        <div>
          <p className="text-sm font-extrabold text-text">SwiftPay</p>
          <p className="text-xs text-text-muted">Secure wallet</p>
        </div>
      </div>

      <nav aria-label="Sections" className="flex flex-col gap-1">
        {visibleNavItems(user?.role).map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            onMouseEnter={() => prefetchRoute(item.path)}
            onFocus={() => prefetchRoute(item.path)}
            className={({ isActive }) =>
              cn(
                'flex min-h-[44px] items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors',
                isActive ? 'bg-brand-soft text-brand' : 'text-text-secondary hover:bg-brand-soft/60 hover:text-text',
              )
            }
          >
            <item.icon aria-hidden size={20} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3 pt-4">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={dark}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-text-secondary hover:bg-brand-soft/60 hover:text-text"
        >
          {dark ? <Sun aria-hidden size={20} /> : <Moon aria-hidden size={20} />}
          {dark ? 'Light mode' : 'Dark mode'}
        </button>

        <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
          <Avatar name={user?.name ?? 'Wallet user'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-text">{user?.name ?? 'Wallet user'}</p>
            <p className="truncate text-xs text-text-muted">{user?.email ?? ''}</p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            aria-label="Log out"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-secondary hover:bg-brand-soft hover:text-text"
          >
            <LogOut aria-hidden size={20} />
          </button>
        </div>
      </div>
    </aside>
  );
}
