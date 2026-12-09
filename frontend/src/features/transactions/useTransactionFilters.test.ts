import { describe, expect, it } from 'vitest';
import { countActiveFilters, DEFAULT_FILTERS, parseTransactionFilters } from './useTransactionFilters';

describe('parseTransactionFilters', () => {
  it('returns defaults for an empty query', () => {
    expect(parseTransactionFilters('')).toEqual(DEFAULT_FILTERS);
  });

  it('keeps valid params', () => {
    expect(parseTransactionFilters('?type=transfer&status=success&from=2026-12-01&to=2026-12-09&search=ada&page=3')).toEqual({
      type: 'transfer',
      status: 'success',
      from: '2026-12-01',
      to: '2026-12-09',
      search: 'ada',
      page: 3,
    });
  });

  it('falls back per-field on invalid values without crashing', () => {
    expect(parseTransactionFilters('?page=abc&type=xyz')).toEqual({ ...DEFAULT_FILTERS });
    expect(parseTransactionFilters('?page=0')).toEqual({ ...DEFAULT_FILTERS, page: 1 });
    expect(parseTransactionFilters('?page=-2&status=success')).toEqual({ ...DEFAULT_FILTERS, status: 'success', page: 1 });
    expect(parseTransactionFilters('?from=not-a-date&to=2026-12-09')).toEqual({ ...DEFAULT_FILTERS, to: '2026-12-09' });
  });
});

describe('countActiveFilters', () => {
  it('ignores defaults and page', () => {
    expect(countActiveFilters(DEFAULT_FILTERS)).toBe(0);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, page: 5 })).toBe(0);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, type: 'fund', search: 'x' })).toBe(2);
  });
});
