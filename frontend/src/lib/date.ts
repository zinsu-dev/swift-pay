const LAGOS_TIME_ZONE = 'Africa/Lagos';

const dateTimeFormat = new Intl.DateTimeFormat('en-NG', {
  timeZone: LAGOS_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const dateShortFormat = new Intl.DateTimeFormat('en-NG', {
  timeZone: LAGOS_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** Full timestamp rendered in Africa/Lagos, e.g. "9 Dec 2026, 10:12 am". */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** Compact date in Africa/Lagos, e.g. "9 Dec 2026". */
export function formatDateShort(iso: string): string {
  return dateShortFormat.format(new Date(iso));
}
