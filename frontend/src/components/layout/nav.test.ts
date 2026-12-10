import { describe, expect, it } from 'vitest';
import { ADMIN_NAV_ITEMS, BOTTOM_NAV_IDS, bottomNavItems, NAV_ITEMS, visibleNavItems } from './nav';

describe('nav config', () => {
  it('hides the admin link for normal users and shows it for admins', () => {
    expect(visibleNavItems('user').some((item) => item.id === 'admin')).toBe(false);
    expect(visibleNavItems(undefined).some((item) => item.id === 'admin')).toBe(false);
    expect(visibleNavItems('admin').some((item) => item.id === 'admin')).toBe(true);
  });

  it('keeps core links visible to everyone', () => {
    for (const role of ['user', 'admin', undefined] as const) {
      const ids = visibleNavItems(role).map((item) => item.id);
      expect(ids).toContain('home');
      expect(ids).toContain('send');
      expect(ids).toContain('transactions');
    }
  });

  it('bottom nav stays within the 4-slot budget (3 links + More)', () => {
    expect(BOTTOM_NAV_IDS.length).toBeLessThanOrEqual(3);
    for (const role of ['user', 'admin'] as const) {
      const items = bottomNavItems(role);
      expect(items.length).toBeLessThanOrEqual(3);
      expect(items.map((item) => item.id)).toEqual(['home', 'send', 'transactions']);
    }
  });

  it('every item has a label, path, and icon', () => {
    for (const item of NAV_ITEMS) {
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.path.startsWith('/')).toBe(true);
      expect(item.icon).toBeDefined();
    }
  });

  it('exposes admin section entries for admins only', () => {
    expect(ADMIN_NAV_ITEMS.map((item) => item.path)).toEqual(['/admin', '/admin/users', '/admin/transactions']);
    for (const item of ADMIN_NAV_ITEMS) {
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.path.startsWith('/admin')).toBe(true);
    }
    // No admin section entry may leak into the shared bottom nav.
    const sharedIds = new Set([...BOTTOM_NAV_IDS]);
    for (const item of ADMIN_NAV_ITEMS) {
      expect(sharedIds.has(item.id as never)).toBe(false);
    }
  });
});
