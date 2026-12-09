import { z } from 'zod';
import { MAX_NARRATION_LENGTH } from './config';
import { MIN_TRANSFER_KOBO } from '@/lib/fees';
import { formatNaira } from '@/lib/money';

export const narrationSchema = z
  .string()
  .max(MAX_NARRATION_LENGTH, `Keep it under ${MAX_NARRATION_LENGTH} characters.`);

/** RHF field values: amount is null until the user types something valid. */
export interface SendAmountValues {
  amountKobo: number | null;
  narration: string;
}

/**
 * Amount schema bound to the live balance (null balance skips the max
 * check; the server still enforces it). Empty input fails as "required".
 */
export function createSendAmountSchema(balanceKobo: number | null): z.ZodType<{ amountKobo: number; narration: string }> {
  const amountNumber =
    balanceKobo === null
      ? z
          .number({ required_error: 'Enter an amount.', invalid_type_error: 'Enter an amount.' })
          .int()
          .min(MIN_TRANSFER_KOBO, `Minimum transfer is ${formatNaira(MIN_TRANSFER_KOBO)}.`)
      : z
          .number({ required_error: 'Enter an amount.', invalid_type_error: 'Enter an amount.' })
          .int()
          .min(MIN_TRANSFER_KOBO, `Minimum transfer is ${formatNaira(MIN_TRANSFER_KOBO)}.`)
          .max(balanceKobo, 'Amount exceeds your available balance.');
  return z.object({
    amountKobo: z
      .unknown()
      .transform((value) => (value === null || value === undefined || value === '' ? undefined : value))
      .pipe(amountNumber),
    narration: narrationSchema,
  });
}
