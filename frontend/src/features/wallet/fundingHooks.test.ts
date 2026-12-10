import { describe, expect, it } from 'vitest';
import { FUNDING_POLL_TIMEOUT_MS, shouldContinueFundingPoll } from './fundingHooks';

const T0 = 1_700_000_000_000;

describe('shouldContinueFundingPoll', () => {
  it('keeps polling while pending inside the window', () => {
    expect(shouldContinueFundingPoll('pending', T0, T0 + 1_000)).toBe(true);
    expect(shouldContinueFundingPoll('pending', T0, T0 + FUNDING_POLL_TIMEOUT_MS - 1)).toBe(true);
  });

  it('stops on final statuses', () => {
    expect(shouldContinueFundingPoll('success', T0, T0 + 1_000)).toBe(false);
    expect(shouldContinueFundingPoll('failed', T0, T0 + 1_000)).toBe(false);
    expect(shouldContinueFundingPoll(undefined, T0, T0 + 1_000)).toBe(false);
  });

  it('stops once the 30s window elapses', () => {
    expect(shouldContinueFundingPoll('pending', T0, T0 + FUNDING_POLL_TIMEOUT_MS)).toBe(false);
    expect(shouldContinueFundingPoll('pending', T0, T0 + 120_000)).toBe(false);
  });
});
