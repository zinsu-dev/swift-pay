/**
 * Time-of-day greeting for the dashboard header.
 * Morning: before 12:00, afternoon: 12:00–16:59, evening: otherwise.
 */
export function getGreeting(now: Date = new Date()): 'Good morning' | 'Good afternoon' | 'Good evening' {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
