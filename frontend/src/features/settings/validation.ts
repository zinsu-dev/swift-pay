import { z } from 'zod';

/** Shared password rules (same bar as registration). */
export const passwordSchema = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .regex(/[A-Z]/, 'Include an uppercase letter (A–Z).')
  .regex(/[a-z]/, 'Include a lowercase letter (a–z).')
  .regex(/[0-9]/, 'Include a number (0–9).');

export const settingsProfileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.'),
});

export type SettingsProfileValues = z.infer<typeof settingsProfileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    message: 'New password must be different from the current one.',
    path: ['newPassword'],
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
