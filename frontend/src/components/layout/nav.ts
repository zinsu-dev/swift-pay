import { ArrowLeftRight, Home, Send, Settings, ShieldCheck, Wallet, type LucideIcon } from 'lucide-react';
import type { Role } from '@/types';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  /** Shown only to this role. Omit for everyone. */
  adminOnly?: boolean;
}

/**
 * Single source of truth for app navigation (sidebar + bottom nav).
 * Bottom nav renders the first three items plus a "More" drawer action.
 */
export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', path: '/dashboard', icon: Home },
  { id: 'send', label: 'Send', path: '/send', icon: Send },
  { id: 'transactions', label: 'Transactions', path: '/transactions', icon: ArrowLeftRight },
  { id: 'fund', label: 'Fund', path: '/fund', icon: Wallet },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
  { id: 'admin', label: 'Admin', path: '/admin', icon: ShieldCheck, adminOnly: true },
];

/** Bottom-nav links (max 3 — the 4th slot is the "More" drawer action). */
export const BOTTOM_NAV_IDS = ['home', 'send', 'transactions'] as const;

/** Items visible to the given role. The admin link requires role "admin". */
export function visibleNavItems(role: Role | null | undefined): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.adminOnly || role === 'admin');
}

/** Admin section entries, rendered from the same nav config. Admins only. */
export interface AdminNavItem {
  id: string;
  label: string;
  path: string;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { id: 'admin-overview', label: 'Overview', path: '/admin' },
  { id: 'admin-users', label: 'Users', path: '/admin/users' },
  { id: 'admin-transactions', label: 'Transactions', path: '/admin/transactions' },
];

/** Bottom-nav subset of the visible items (always ≤ 3 + More action). */
export function bottomNavItems(role: Role | null | undefined): NavItem[] {
  const visible = visibleNavItems(role);
  return BOTTOM_NAV_IDS.map((id) => visible.find((item) => item.id === id)).filter(
    (item): item is NavItem => item !== undefined,
  );
}
