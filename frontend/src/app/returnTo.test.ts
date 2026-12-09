import { describe, expect, it } from 'vitest';
import { isSafeReturnTo, safeReturnTo } from './returnTo';

describe('isSafeReturnTo', () => {
  it('accepts internal absolute paths', () => {
    expect(isSafeReturnTo('/dashboard')).toBe(true);
    expect(isSafeReturnTo('/')).toBe(true);
    expect(isSafeReturnTo('/admin/users?page=2')).toBe(true);
    expect(isSafeReturnTo('/login?returnTo=%2Fadmin')).toBe(true);
  });

  it('rejects protocol-relative URLs, absolute URLs, and non-paths', () => {
    expect(isSafeReturnTo('//evil.com')).toBe(false);
    expect(isSafeReturnTo('/\\evil.com')).toBe(false);
    expect(isSafeReturnTo('https://evil.com')).toBe(false);
    expect(isSafeReturnTo('http://evil.com/phish')).toBe(false);
    expect(isSafeReturnTo('dashboard')).toBe(false);
    expect(isSafeReturnTo('')).toBe(false);
  });

  it('rejects non-strings', () => {
    expect(isSafeReturnTo(null)).toBe(false);
    expect(isSafeReturnTo(undefined)).toBe(false);
    expect(isSafeReturnTo(42)).toBe(false);
    expect(isSafeReturnTo({})).toBe(false);
  });
});

describe('safeReturnTo', () => {
  it('returns the path when safe, the fallback otherwise', () => {
    expect(safeReturnTo('/dashboard')).toBe('/dashboard');
    expect(safeReturnTo('//evil.com')).toBe('/dashboard');
    expect(safeReturnTo(null, '/login')).toBe('/login');
  });
});
