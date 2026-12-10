/**
 * Transfer fee schedule — integer kobo only, no floating-point math.
 * Shared by the client preview and the mock server so both agree.
 */

/** Minimum transfer amount: ₦100. */
export const MIN_TRANSFER_KOBO = 10_000;

/** Single-transaction ceiling enforced server-side. */
export const SINGLE_TXN_LIMIT_KOBO = 20_000_000;

/** Fee tiers (kobo): < ₦5,000 → ₦10; < ₦50,000 → ₦25; else ₦50. */
const FEE_TIERS: ReadonlyArray<{ below: number; fee: number }> = [
  { below: 500_000, fee: 1_000 },
  { below: 5_000_000, fee: 2_500 },
];

/** Flat fallback fee for amounts at/above the top tier. */
const TOP_TIER_FEE = 5_000;

/** Fee preview for an amount. Returns 0 for non-positive input. */
export function previewTransferFee(amountKobo: number): number {
  if (!Number.isInteger(amountKobo) || amountKobo <= 0) return 0;
  for (const tier of FEE_TIERS) {
    if (amountKobo < tier.below) return tier.fee;
  }
  return TOP_TIER_FEE;
}

/** Total to debit = amount + fee, integer addition only. */
export function getTransferTotal(amountKobo: number, feeKobo?: number): number {
  return amountKobo + (feeKobo ?? previewTransferFee(amountKobo));
}

/**
 * Largest amount whose total (amount + fee) still fits the balance.
 * Returns 0 when even the minimum transfer cannot be covered.
 */
export function maxSendable(balanceKobo: number): number {
  if (!Number.isInteger(balanceKobo) || balanceKobo <= MIN_TRANSFER_KOBO) return 0;
  const candidateFees = [1_000, 2_500, 5_000];
  let best = 0;
  for (const fee of candidateFees) {
    const amount = balanceKobo - fee;
    if (amount >= MIN_TRANSFER_KOBO && previewTransferFee(amount) <= fee) {
      best = Math.max(best, amount);
    }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/* Funding (Paystack) placeholders — integer kobo only, no floats.     */
/* ------------------------------------------------------------------ */

/** Minimum funding amount: ₦1,000. */
export const MIN_FUND_KOBO = 100_000;

/** Maximum funding amount per attempt: ₦5,000,000. */
export const MAX_FUND_KOBO = 500_000_000;

/** Quick-amount chips, in kobo: ₦1,000 / ₦5,000 / ₦10,000 / ₦20,000. */
export const QUICK_FUND_AMOUNTS_KOBO: readonly number[] = [100_000, 500_000, 1_000_000, 2_000_000];

/** Funding fee rate in basis points (150 = 1.5%), capped below. */
const FUND_FEE_BASIS_POINTS = 150;

/** Funding fee cap: ₦2,000. */
const FUND_FEE_CAP_KOBO = 200_000;

/**
 * Placeholder funding fee: 1.5% of the amount, capped at ₦2,000.
 * Integer math only — multiply first, then floor-divide.
 */
export function previewFundingFee(amountKobo: number): number {
  if (!Number.isInteger(amountKobo) || amountKobo <= 0) return 0;
  return Math.min(Math.floor((amountKobo * FUND_FEE_BASIS_POINTS) / 10_000), FUND_FEE_CAP_KOBO);
}

/** Total to be charged = amount + fee, integer addition only. */
export function getFundingTotal(amountKobo: number, feeKobo?: number): number {
  return amountKobo + (feeKobo ?? previewFundingFee(amountKobo));
}
