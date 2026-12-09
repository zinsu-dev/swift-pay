import { describe, expect, it } from 'vitest';
import { createSendAmountSchema, narrationSchema } from './validation';

const BALANCE = 24_575_000;

describe('createSendAmountSchema', () => {
  it('accepts a valid amount within the balance', () => {
    const result = createSendAmountSchema(BALANCE).safeParse({ amountKobo: 2_500_000, narration: 'Lunch' });
    expect(result.success).toBe(true);
  });

  it('rejects empty, below-minimum, and over-balance amounts', () => {
    const schema = createSendAmountSchema(BALANCE);
    expect(schema.safeParse({ amountKobo: null, narration: '' }).success).toBe(false);
    const belowMin = schema.safeParse({ amountKobo: 9_999, narration: '' });
    expect(belowMin.success).toBe(false);
    if (!belowMin.success) {
      expect(belowMin.error.issues[0]?.message).toContain('₦100.00');
    }
    const overBalance = schema.safeParse({ amountKobo: BALANCE + 1, narration: '' });
    expect(overBalance.success).toBe(false);
    if (!overBalance.success) {
      expect(overBalance.error.issues[0]?.message).toContain('available balance');
    }
  });

  it('skips the max check when the balance is unknown', () => {
    const schema = createSendAmountSchema(null);
    expect(schema.safeParse({ amountKobo: 99_000_000, narration: '' }).success).toBe(true);
    expect(schema.safeParse({ amountKobo: 9_999, narration: '' }).success).toBe(false);
  });

  it('rejects non-integers', () => {
    expect(createSendAmountSchema(BALANCE).safeParse({ amountKobo: 10.5, narration: '' }).success).toBe(false);
  });
});

describe('narrationSchema', () => {
  it('allows empty and enforces the 100-char limit', () => {
    expect(narrationSchema.safeParse('').success).toBe(true);
    expect(narrationSchema.safeParse('x'.repeat(100)).success).toBe(true);
    expect(narrationSchema.safeParse('x'.repeat(101)).success).toBe(false);
  });
});
