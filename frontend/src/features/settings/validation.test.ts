import { describe, expect, it } from 'vitest';
import { changePasswordSchema, settingsProfileSchema } from './validation';

describe('settingsProfileSchema', () => {
  it('accepts a reasonable display name', () => {
    expect(settingsProfileSchema.safeParse({ name: 'Adaeze Okafor' }).success).toBe(true);
  });

  it('rejects blank or single-character names', () => {
    expect(settingsProfileSchema.safeParse({ name: '' }).success).toBe(false);
    expect(settingsProfileSchema.safeParse({ name: 'A' }).success).toBe(false);
    expect(settingsProfileSchema.safeParse({}).success).toBe(false);
  });
});

describe('changePasswordSchema', () => {
  const valid = {
    currentPassword: 'OldPassword123',
    newPassword: 'BrandNewPass123',
    confirmPassword: 'BrandNewPass123',
  };

  it('accepts a strong, matching new password', () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it('requires the current password', () => {
    const result = changePasswordSchema.safeParse({ ...valid, currentPassword: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.join('.') === 'currentPassword')).toBe(true);
    }
  });

  it('rejects weak new passwords', () => {
    for (const newPassword of ['short1A', 'alllowercase123', 'ALLUPPERCASE123', 'NoDigitsHere']) {
      const result = changePasswordSchema.safeParse({ ...valid, newPassword, confirmPassword: newPassword });
      expect(result.success).toBe(false);
    }
  });

  it('rejects mismatched and identical-to-current passwords', () => {
    const mismatch = changePasswordSchema.safeParse({ ...valid, confirmPassword: 'OtherPass123' });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues.some((issue) => issue.path.join('.') === 'confirmPassword')).toBe(true);
    }
    const same = changePasswordSchema.safeParse({ ...valid, newPassword: valid.currentPassword, confirmPassword: valid.currentPassword });
    expect(same.success).toBe(false);
  });
});
