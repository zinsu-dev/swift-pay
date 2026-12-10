import { describe, expect, it } from 'vitest';
import { isAllowedCheckoutUrl } from './config';

describe('isAllowedCheckoutUrl', () => {
  it('accepts the Paystack checkout host over https', () => {
    expect(isAllowedCheckoutUrl('https://checkout.paystack.com/pay/abc123')).toBe(true);
    expect(isAllowedCheckoutUrl('https://CHECKOUT.PAYSTACK.COM/pay/x')).toBe(true);
  });

  it('rejects non-https schemes', () => {
    expect(isAllowedCheckoutUrl('http://checkout.paystack.com/pay/abc123')).toBe(false);
    expect(isAllowedCheckoutUrl('javascript:alert(1)')).toBe(false);
  });

  it('rejects non-allowlisted hosts, including lookalikes and subdomains', () => {
    expect(isAllowedCheckoutUrl('https://evil.com/pay/abc')).toBe(false);
    expect(isAllowedCheckoutUrl('https://checkout.paystack.com.evil.com/pay')).toBe(false);
    expect(isAllowedCheckoutUrl('https://evil.checkout.paystack.com/pay')).toBe(false);
    expect(isAllowedCheckoutUrl('https://paystack.com/pay/abc')).toBe(false);
  });

  it('rejects garbage input', () => {
    expect(isAllowedCheckoutUrl('')).toBe(false);
    expect(isAllowedCheckoutUrl('not a url')).toBe(false);
    expect(isAllowedCheckoutUrl('/relative/path')).toBe(false);
    expect(isAllowedCheckoutUrl(null)).toBe(false);
    expect(isAllowedCheckoutUrl(undefined)).toBe(false);
    expect(isAllowedCheckoutUrl(42)).toBe(false);
  });
});
