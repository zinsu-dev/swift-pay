import { describe, expect, it } from 'vitest';
import { flagReasonSchema, freezeReasonSchema } from './validation';

describe('freezeReasonSchema', () => {
  it('accepts a 10–200 character reason', () => {
    expect(freezeReasonSchema.safeParse({ reason: 'Suspected account takeover — BVN mismatch.' }).success).toBe(true);
    expect(freezeReasonSchema.safeParse({ reason: 'a'.repeat(10) }).success).toBe(true);
    expect(freezeReasonSchema.safeParse({ reason: 'a'.repeat(200) }).success).toBe(true);
  });

  it('rejects missing, short, and overlong reasons', () => {
    expect(freezeReasonSchema.safeParse({ reason: '' }).success).toBe(false);
    expect(freezeReasonSchema.safeParse({ reason: 'too short' }).success).toBe(false);
    expect(freezeReasonSchema.safeParse({ reason: 'a'.repeat(201) }).success).toBe(false);
    expect(freezeReasonSchema.safeParse({}).success).toBe(false);
  });

  it('trims whitespace before measuring length', () => {
    expect(freezeReasonSchema.safeParse({ reason: '   too short   ' }).success).toBe(false);
  });
});

describe('flagReasonSchema', () => {
  it('accepts a valid reason and rejects an empty one', () => {
    expect(flagReasonSchema.safeParse({ reason: 'Amount far above customer profile.' }).success).toBe(true);
    expect(flagReasonSchema.safeParse({ reason: '' }).success).toBe(false);
  });
});
