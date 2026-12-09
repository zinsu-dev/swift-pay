import { describe, expect, it } from 'vitest';
import { formatDateShort, formatDateTime } from './date';

describe('formatDateTime', () => {
  it('renders UTC as Lagos time (UTC+1)', () => {
    // 09:12 UTC == 10:12 in Lagos
    const text = formatDateTime('2026-12-08T09:12:00.000Z');
    expect(text).toContain('8 Dec 2026');
    expect(text).toContain('10:12');
  });

  it('rolls the day over at the Lagos midnight boundary', () => {
    // 23:30 UTC == 00:30 next day in Lagos
    const text = formatDateTime('2026-12-08T23:30:00.000Z');
    expect(text).toContain('9 Dec 2026');
  });
});

describe('formatDateShort', () => {
  it('renders a compact Lagos date', () => {
    expect(formatDateShort('2026-12-08T09:12:00.000Z')).toContain('8 Dec 2026');
  });
});
