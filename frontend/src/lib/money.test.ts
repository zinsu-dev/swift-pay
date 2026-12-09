import { describe, expect, it } from 'vitest';
import { formatNaira, toKobo } from './money';

describe('formatNaira', () => {
  it('formats the smoke-test balance', () => {
    expect(formatNaira(15005000)).toBe('₦150,050.00');
  });

  it('formats zero, kobo-only, and large values', () => {
    expect(formatNaira(0)).toBe('₦0.00');
    expect(formatNaira(1)).toBe('₦0.01');
    expect(formatNaira(250)).toBe('₦2.50');
    expect(formatNaira(125000000)).toBe('₦1,250,000.00');
  });

  it('rejects non-integers and unsafe integers', () => {
    expect(() => formatNaira(10.5)).toThrow(TypeError);
    expect(() => formatNaira(Number.NaN)).toThrow(TypeError);
    expect(() => formatNaira(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });
});

describe('toKobo', () => {
  it('parses valid Naira input without float math', () => {
    expect(toKobo('150050')).toBe(15005000);
    expect(toKobo('150,050.00')).toBe(15005000);
    expect(toKobo('₦150,050.00')).toBe(15005000);
    expect(toKobo('2.50')).toBe(250);
    expect(toKobo('0.01')).toBe(1);
    expect(toKobo('0')).toBe(0);
    expect(toKobo(100)).toBe(10000);
  });

  it('returns null for letters, negatives, and bad decimals', () => {
    expect(toKobo('abc')).toBeNull();
    expect(toKobo('12a34')).toBeNull();
    expect(toKobo('-50')).toBeNull();
    expect(toKobo('-₦20.00')).toBeNull();
    expect(toKobo('10.555')).toBeNull();
    expect(toKobo('12.345')).toBeNull();
    expect(toKobo('')).toBeNull();
    expect(toKobo('   ')).toBeNull();
    expect(toKobo('.')).toBeNull();
    expect(toKobo('1.2.3')).toBeNull();
  });

  it('returns null for non-string/non-number input', () => {
    expect(toKobo(null)).toBeNull();
    expect(toKobo(undefined)).toBeNull();
    expect(toKobo(Number.NaN)).toBeNull();
    expect(toKobo(Number.POSITIVE_INFINITY)).toBeNull();
    expect(toKobo(true)).toBeNull();
    expect(toKobo({})).toBeNull();
  });

  it('round-trips with formatNaira', () => {
    expect(formatNaira(toKobo('150,050.00') ?? -1)).toBe('₦150,050.00');
  });
});
