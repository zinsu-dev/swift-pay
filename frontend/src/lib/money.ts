/**
 * Money helpers — the ONLY place Naira amounts are converted.
 * Rule: balances, payloads, and state are integer kobo. Display goes through
 * formatNaira(); user input comes back through toKobo(). No floats anywhere.
 *
 * 1 NGN = 100 kobo.
 */

const GROUP = new Intl.NumberFormat('en-NG', {
  useGrouping: true,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format integer kobo as Naira: formatNaira(15005000) → "₦150,050.00".
 * Throws TypeError for non-integers, RangeError beyond safe integers.
 */
export function formatNaira(kobo: number): string {
  if (!Number.isInteger(kobo)) {
    throw new TypeError(`formatNaira expects integer kobo, got ${String(kobo)}`);
  }
  if (!Number.isSafeInteger(kobo)) {
    throw new RangeError('formatNaira: amount exceeds safe integer range');
  }
  const sign = kobo < 0 ? '-' : '';
  const abs = Math.abs(kobo);
  const naira = Math.floor(abs / 100);
  const remainder = abs % 100;
  return `${sign}₦${GROUP.format(naira)}.${String(remainder).padStart(2, '0')}`;
}

const VALID_AMOUNT = /^\d+(\.\d{1,2})?$/;

/**
 * Parse user input to integer kobo. Accepts strings like "150050",
 * "150,050.00", "₦150,050" and plain numbers (100 → 10000 kobo).
 * Returns null for anything invalid: letters, negatives, empty, or more
 * than 2 decimal places. Never uses floating-point math.
 */
export function toKobo(input: unknown): number | null {
  let raw: string;

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    raw = String(input);
  } else if (typeof input === 'string') {
    raw = input;
  } else {
    return null;
  }

  // Strip harmless formatting only: ₦ sign, commas, whitespace.
  const cleaned = raw.replace(/[₦\s,]/g, '');
  if (cleaned === '' || cleaned.includes('-')) return null;
  if (!VALID_AMOUNT.test(cleaned)) return null;

  const dot = cleaned.indexOf('.');
  const intPart = dot === -1 ? cleaned : cleaned.slice(0, dot);
  const fracPart = dot === -1 ? '' : cleaned.slice(dot + 1);

  // Guard against absurd lengths before Number() loses precision.
  if (intPart.length > 15) return null;

  const naira = Number(intPart);
  const frac = fracPart === '' ? 0 : Number(fracPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(naira) || !Number.isSafeInteger(frac)) return null;

  const kobo = naira * 100 + frac;
  if (!Number.isSafeInteger(kobo)) return null;
  return kobo;
}
