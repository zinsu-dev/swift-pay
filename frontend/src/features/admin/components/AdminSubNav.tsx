import { NavLink } from 'react-router-dom';
import { ADMIN_NAV_ITEMS } from '@/components/layout/nav';
import { cn } from '@/lib/cn';

/** In-section tabs for the admin area. All entries resolve from the nav config. */
export function AdminSubNav(): React.JSX.Element {
  return (
    <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1">
      {ADMIN_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.id}
          to={item.path}
          end={item.path === '/admin'}
          className={({ isActive }) =>
            cn(
              'flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors',
              isActive ? 'bg-brand text-brand-foreground' : 'text-text-secondary hover:bg-brand-soft/60 hover:text-text',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
