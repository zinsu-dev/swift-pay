import { expect, test } from '@playwright/test';
import { loginAs, readMockCounter } from './helpers';

test.describe('expired token recovery', () => {
  test('a single refresh recovers the session and the page keeps working', async ({ page }) => {
    await loginAs(page);
    await expect(page.getByText('₦245,750.00')).toBeVisible();

    const baseline = await readMockCounter(page, '__mswRefreshCalls');

    // Expire the access token once, then force a refetch by navigating
    // away and back after the cache goes stale.
    await page.evaluate(() => {
      window.localStorage.setItem('swiftpay-mock-auth', 'expire-once');
    });
    await page.waitForTimeout(11_000);
    await page.goto('/send');
    await page.goto('/dashboard');

    // The app recovers without logging out: exactly one refresh fired.
    await expect(page.getByText('₦245,750.00')).toBeVisible({ timeout: 15_000 });
    expect(await readMockCounter(page, '__mswRefreshCalls')).toBe(baseline + 1);

    // No retry storm: the count stays put afterwards.
    await page.waitForTimeout(2000);
    expect(await readMockCounter(page, '__mswRefreshCalls')).toBe(baseline + 1);

    // Navigation still works after recovery.
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible();
  });
});
