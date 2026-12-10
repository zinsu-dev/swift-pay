import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Ellipsis, LogOut, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/features/auth/useAuth';
import { useLogout } from '@/features/auth/useLogout';
import { Avatar, Drawer } from '@/components/ui';
import { prefetchRoute } from '@/app/prefetch';
import { bottomNavItems, visibleNavItems } from './nav';
import { cn } from '@/lib/cn';

/** Mobile bottom nav (< md): 3 links + a "More" drawer action. */
export function BottomNav(): React.JSX.Element {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const { mutate: logout } = useLogout();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const dark = theme === 'dark';
  const items = bottomNavItems(user?.role);
  const moreItems = visibleNavItems(user?.role).filter((item) => !items.some((link) => link.id === item.id));

  return (
    <>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {items.map((item) => (
            <NavLink
              key={item.id}
              to={item.path}
              aria-label={item.label}
              onMouseEnter={() => prefetchRoute(item.path)}
              onFocus={() => prefetchRoute(item.path)}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-semibold',
                  isActive ? 'text-brand' : 'text-text-muted',
                )
              }
            >
              <item.icon aria-hidden size={22} strokeWidth={2} />
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-label="Open more options"
            aria-haspopup="dialog"
            className="flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-semibold text-text-muted"
          >
            <Ellipsis aria-hidden size={22} />
            More
          </button>
        </div>
      </nav>

      <Drawer open={moreOpen} onOpenChange={setMoreOpen} title="More options">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
          <Avatar name={user?.name ?? 'Wallet user'} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-text">{user?.name ?? 'Wallet user'}</p>
            <p className="truncate text-xs text-text-muted">{user?.email ?? ''}</p>
          </div>
        </div>

        <nav aria-label="More sections" className="mt-3 flex flex-col gap-1">
          {moreItems.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              onClick={() => setMoreOpen(false)}
              onMouseEnter={() => prefetchRoute(item.path)}
              onFocus={() => prefetchRoute(item.path)}
              className="flex min-h-[44px] items-center gap-3 rounded-md px-3 text-sm font-semibold text-text-secondary hover:bg-brand-soft/60 hover:text-text"
            >
              <item.icon aria-hidden size={20} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-3 space-y-1 border-t border-border pt-3">
          <button
            type="button"
            onClick={toggle}
            aria-pressed={dark}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-text-secondary hover:bg-brand-soft/60 hover:text-text"
          >
            {dark ? <Sun aria-hidden size={20} /> : <Moon aria-hidden size={20} />}
            {dark ? 'Switch to light mode' : 'Switch to dark mode'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              logout();
              navigate('/login', { replace: true });
            }}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-text-secondary hover:bg-brand-soft/60 hover:text-text"
          >
            <LogOut aria-hidden size={20} />
            Log out
          </button>
        </div>
      </Drawer>
    </>
  );
}
