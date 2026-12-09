import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from './validation';

const VALID = {
  name: 'Adaeze Okafor',
  email: 'ada@example.com',
  password: 'Strong123',
  confirmPassword: 'Strong123',
};

describe('registerSchema', () => {
  it('accepts a strong matching password', () => {
    expect(registerSchema.safeParse(VALID).success).toBe(true);
  });

  it('rejects short passwords', () => {
    const result = registerSchema.safeParse({ ...VALID, password: 'Aa1', confirmPassword: 'Aa1' });
    expect(result.success).toBe(false);
  });

  it('rejects passwords missing upper, lower, or digit', () => {
    for (const password of ['alllowercase1', 'ALLUPPERCASE1', 'NoNumbersHere']) {
      expect(registerSchema.safeParse({ ...VALID, password, confirmPassword: password }).success).toBe(false);
    }
  });

  it('rejects mismatched confirmation on the confirmPassword path', () => {
    const result = registerSchema.safeParse({ ...VALID, confirmPassword: 'Other123' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.join('.') === 'confirmPassword')).toBe(true);
    }
  });

  it('rejects bad emails and short names', () => {
    expect(registerSchema.safeParse({ ...VALID, email: 'not-an-email' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...VALID, name: 'A' }).success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('accepts valid credentials shape', () => {
    expect(loginSchema.safeParse({ email: 'ada@example.com', password: 'whatever' }).success).toBe(true);
  });

  it('rejects bad email and empty password', () => {
    expect(loginSchema.safeParse({ email: 'nope', password: 'x' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'ada@example.com', password: '' }).success).toBe(false);
  });
});
