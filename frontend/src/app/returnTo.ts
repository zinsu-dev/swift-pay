/**
 * returnTo validation — prevents open redirects after login.
 * Only same-origin absolute paths are allowed ("/dashboard", not "//evil" or URLs).
 */
export function isSafeReturnTo(path: unknown): path is string {
  if (typeof path !== 'string' || path === '') return false;
  if (!path.startsWith('/')) return false;
  if (path.startsWith('//') || path.startsWith('/\\')) return false;
  return true;
}

/** Return the redirect target, falling back when the value is unsafe. */
export function safeReturnTo(path: unknown, fallback = '/dashboard'): string {
  return isSafeReturnTo(path) ? path : fallback;
}
