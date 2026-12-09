import { describe, expect, it } from 'vitest';
import { getGreeting } from './greeting';

function atHour(hour: number, minute = 0): Date {
  const date = new Date(2026, 5, 15, hour, minute);
  return date;
}

describe('getGreeting', () => {
  it('greets morning before noon', () => {
    expect(getGreeting(atHour(0))).toBe('Good morning');
    expect(getGreeting(atHour(5))).toBe('Good morning');
    expect(getGreeting(atHour(11, 59))).toBe('Good morning');
  });

  it('greets afternoon from 12:00 to 16:59', () => {
    expect(getGreeting(atHour(12))).toBe('Good afternoon');
    expect(getGreeting(atHour(15, 30))).toBe('Good afternoon');
    expect(getGreeting(atHour(16, 59))).toBe('Good afternoon');
  });

  it('greets evening from 17:00 onwards', () => {
    expect(getGreeting(atHour(17))).toBe('Good evening');
    expect(getGreeting(atHour(21))).toBe('Good evening');
    expect(getGreeting(atHour(23, 59))).toBe('Good evening');
  });
});
