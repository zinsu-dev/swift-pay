import { z } from 'zod';

/** Backend references look like opaque tokens: letters, digits, -, _. */
const REFERENCE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

const referenceSchema = z.string().regex(REFERENCE_PATTERN).optional().catch(undefined);

/**
 * Resolve the funding reference: ?reference= first, then ?trxref=
 * (Paystack's own param), then the sessionStorage fallback saved just
 * before the redirect. Returns null when nothing usable is present.
 * Only the reference string is ever read — no amounts, no tokens.
 */
export function parseFundingReference(search: string, sessionReference: string | null): string | null {
  const params = new URLSearchParams(search);
  const parsed = referenceSchema.safeParse(params.get('reference') ?? undefined);
  if (parsed.success && parsed.data) return parsed.data;
  const trxref = referenceSchema.safeParse(params.get('trxref') ?? undefined);
  if (trxref.success && trxref.data) return trxref.data;
  const stored = referenceSchema.safeParse(sessionReference);
  if (stored.success && stored.data) return stored.data;
  return null;
}

/**
 * sessionStorage key for the in-flight funding reference. Storing ONLY
 * the reference lets the callback survive a full-page Paystack redirect
 * even if the return URL drops its query params. Cleared on final status.
 */
export const PENDING_FUNDING_REF_KEY = 'pendingFundingRef';

export function savePendingFundingRef(reference: string): void {
  try {
    window.sessionStorage.setItem(PENDING_FUNDING_REF_KEY, reference);
  } catch {
    // Storage unavailable (private mode) — the URL params still carry it.
  }
}

export function readPendingFundingRef(): string | null {
  try {
    return window.sessionStorage.getItem(PENDING_FUNDING_REF_KEY);
  } catch {
    return null;
  }
}

export function clearPendingFundingRef(): void {
  try {
    window.sessionStorage.removeItem(PENDING_FUNDING_REF_KEY);
  } catch {
    // Already gone or unavailable — nothing to do.
  }
}
