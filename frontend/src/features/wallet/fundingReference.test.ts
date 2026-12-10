import { describe, expect, it } from 'vitest';
import { parseFundingReference } from './fundingReference';

describe('parseFundingReference', () => {
  it('prefers ?reference= over everything else', () => {
    expect(parseFundingReference('?reference=FND-1&trxref=FND-2', 'FND-3')).toBe('FND-1');
    expect(parseFundingReference('?reference=FND-9', null)).toBe('FND-9');
  });

  it('falls back to ?trxref= (Paystack param), then sessionStorage', () => {
    expect(parseFundingReference('?trxref=FND-2', 'FND-3')).toBe('FND-2');
    expect(parseFundingReference('', 'FND-3')).toBe('FND-3');
    expect(parseFundingReference('?foo=bar', 'FND-3')).toBe('FND-3');
  });

  it('returns null when nothing usable is present', () => {
    expect(parseFundingReference('', null)).toBeNull();
    expect(parseFundingReference('?foo=bar', null)).toBeNull();
    expect(parseFundingReference('?reference=', null)).toBeNull();
  });

  it('rejects malformed references and falls through', () => {
    expect(parseFundingReference('?reference=https://evil.com', 'FND-3')).toBe('FND-3');
    expect(parseFundingReference('?reference=FND 1!', 'also bad!')).toBeNull();
    expect(parseFundingReference('', 'https://evil.com')).toBeNull();
  });
});
