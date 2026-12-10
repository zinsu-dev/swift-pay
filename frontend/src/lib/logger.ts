/** Minimal structured logger. Silent in production; dev-only console output. */
type LogArgs = [message: string, ...rest: Array<unknown>];

function devLog(level: 'debug' | 'info' | 'warn' | 'error', args: LogArgs): void {
  // import.meta.env.PROD is statically replaced at build time, so the
  // dev branch (and any data passed only to it) is dropped from prod bundles.
  if (import.meta.env.PROD) return;
  const [message, ...rest] = args;
  const tag = '[SwiftPay]';
  if (level === 'debug') console.debug(tag, message, ...rest);
  else if (level === 'info') console.info(tag, message, ...rest);
  else if (level === 'warn') console.warn(tag, message, ...rest);
  else console.error(tag, message, ...rest);
}

/**
 * Never pass amounts, references, tokens, passwords, PINs, emails, names,
 * or full request/response payloads to these helpers. Log codes and counts.
 *
 * To wire Sentry (or any reporter), replace the body of reportError with:
 *
 *   // import * as Sentry from '@sentry/react';
 *   // Sentry.captureException(error, { extra: { context } });
 */
export const logger = {
  debug: (...args: LogArgs): void => devLog('debug', args),
  info: (...args: LogArgs): void => devLog('info', args),
  warn: (...args: LogArgs): void => devLog('warn', args),
  error: (...args: LogArgs): void => devLog('error', args),
  reportError(error: unknown, context?: Record<string, string>): void {
    if (import.meta.env.PROD) return;
    // Strip everything except a safe string summary.
    const summary = error instanceof Error ? error.message : 'Unknown error';
    console.error('[SwiftPay] reportError:', summary, context ?? {});
    // Sentry hook: Sentry.captureException(error, { extra: context });
  },
};
