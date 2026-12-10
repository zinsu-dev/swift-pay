import { z } from 'zod';
import { MAX_FUND_KOBO, MIN_FUND_KOBO } from '@/lib/fees';
import { formatNaira } from '@/lib/money';

/** RHF field values: amount is null until the user types something valid. */
export interface FundAmountValues {
  amountKobo: number | null;
}

/** Funding amount: required, integer, within the configured min/max. */
export function createFundAmountSchema() {
  return z.object({
    amountKobo: z
      .unknown()
      .transform((value) => (value === null || value === undefined || value === '' ? undefined : value))
      .pipe(
        z
          .number({ required_error: 'Enter an amount.', invalid_type_error: 'Enter an amount.' })
          .int()
          .min(MIN_FUND_KOBO, `Minimum funding is ${formatNaira(MIN_FUND_KOBO)}.`)
          .max(MAX_FUND_KOBO, `Maximum funding is ${formatNaira(MAX_FUND_KOBO)}.`),
      ),
  });
}

/** Validated (post-Zod) funding form output — amount is a real integer. */
export type ValidatedFundAmount = z.output<ReturnType<typeof createFundAmountSchema>>;
