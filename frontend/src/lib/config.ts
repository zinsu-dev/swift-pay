/**
 * Allowlisted hosts for external payment redirects. A checkout URL must be
 * https AND land on one of these exact hosts — no subdomains, no lookalikes.
 */
export const PAYSTACK_CHECKOUT_HOSTS: readonly string[] = ['checkout.paystack.com'];

/**
 * Validate an external redirect URL before handing the user to it.
 * Returns true only for https URLs on an allowlisted host.
 */
export function isAllowedCheckoutUrl(raw: unknown): boolean {
  if (typeof raw !== 'string' || raw === '') return false;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  return PAYSTACK_CHECKOUT_HOSTS.some((host) => parsed.hostname.toLowerCase() === host);
}
