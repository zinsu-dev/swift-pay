import { describe, expect, it } from 'vitest';
import {
  getFundingTotal,
  getTransferTotal,
  maxSendable,
  MAX_FUND_KOBO,
  MIN_FUND_KOBO,
  MIN_TRANSFER_KOBO,
  previewFundingFee,
  previewTransferFee,
  QUICK_FUND_AMOUNTS_KOBO,
  SINGLE_TXN_LIMIT_KOBO,
} from './fees';

describe('previewTransferFee', () => {
  it('applies the tiered schedule with integer math', () => {
    expect(previewTransferFee(100)).toBe(1_000);
    expect(previewTransferFee(499_999)).toBe(1_000);
    expect(previewTransferFee(500_000)).toBe(2_500);
    expect(previewTransferFee(4_999_999)).toBe(2_500);
    expect(previewTransferFee(5_000_000)).toBe(5_000);
    expect(previewTransferFee(SINGLE_TXN_LIMIT_KOBO)).toBe(5_000);
  });

  it('returns 0 for non-positive or non-integer input', () => {
    expect(previewTransferFee(0)).toBe(0);
    expect(previewTransferFee(-500)).toBe(0);
    expect(previewTransferFee(10.5)).toBe(0);
  });
});

describe('getTransferTotal', () => {
  it('adds amount + fee with integer addition only', () => {
    expect(getTransferTotal(2_500_000)).toBe(2_500_000 + 2_500);
    const total = getTransferTotal(1_000_000, 2_500);
    expect(total).toBe(1_002_500);
    expect(Number.isInteger(total)).toBe(true);
  });
});

describe('maxSendable', () => {
  it('fits amount + fee inside the balance', () => {
    for (const balance of [24_575_000, 1_000_000, 510_000, 11_000]) {
      const amount = maxSendable(balance);
      expect(getTransferTotal(amount)).toBeLessThanOrEqual(balance);
      expect(getTransferTotal(amount + 100)).toBeGreaterThan(balance);
    }
  });

  it('returns 0 when even the minimum cannot be covered', () => {
    expect(maxSendable(0)).toBe(0);
    expect(maxSendable(MIN_TRANSFER_KOBO)).toBe(0);
    expect(maxSendable(-100)).toBe(0);
  });
});

describe('previewFundingFee', () => {
  it('charges 1.5% using integer math only', () => {
    expect(previewFundingFee(100_000)).toBe(1_500);
    expect(previewFundingFee(1_000_000)).toBe(15_000);
    expect(previewFundingFee(2_000_000)).toBe(30_000);
    expect(Number.isInteger(previewFundingFee(333_333))).toBe(true);
  });

  it('caps the fee at ₦2,000', () => {
    expect(previewFundingFee(20_000_000)).toBe(200_000);
    expect(previewFundingFee(MAX_FUND_KOBO)).toBe(200_000);
  });

  it('returns 0 for non-positive or non-integer input', () => {
    expect(previewFundingFee(0)).toBe(0);
    expect(previewFundingFee(-100)).toBe(0);
    expect(previewFundingFee(10.5)).toBe(0);
  });
});

describe('funding config', () => {
  it('keeps quick chips within min/max', () => {
    for (const amount of QUICK_FUND_AMOUNTS_KOBO) {
      expect(amount).toBeGreaterThanOrEqual(MIN_FUND_KOBO);
      expect(amount).toBeLessThanOrEqual(MAX_FUND_KOBO);
    }
    expect(getFundingTotal(QUICK_FUND_AMOUNTS_KOBO[0] as number)).toBe(
      (QUICK_FUND_AMOUNTS_KOBO[0] as number) + previewFundingFee(QUICK_FUND_AMOUNTS_KOBO[0] as number),
    );
  });
});
