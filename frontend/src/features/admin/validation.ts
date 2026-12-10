import { z } from 'zod';

const reasonField = z
  .string()
  .trim()
  .min(10, 'Give a reason of at least 10 characters.')
  .max(200, 'Keep the reason under 200 characters.');

/** Freezing a user requires a written reason. Never auto-filled. */
export const freezeReasonSchema = z.object({
  reason: reasonField,
});

export type FreezeReasonValues = z.infer<typeof freezeReasonSchema>;

/** Flagging a transaction requires a written reason. */
export const flagReasonSchema = z.object({
  reason: reasonField,
});

export type FlagReasonValues = z.infer<typeof flagReasonSchema>;
