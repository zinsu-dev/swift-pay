import { expect, test } from '@playwright/test';
import { loginAs } from './helpers';

test.describe('fund wallet via mock Paystack', () => {
  test('enter amount → redirect → callback verifies → success updates balance', async ({ page }) => {
    await loginAs(page);

    // When the app redirects to the mock Paystack checkout, send the
    // browser straight back to our callback — exactly what a real
    // Paystack redirect back to the app would do.
    await page.route('https://checkout.paystack.com/**', async (route) => {
      const url = new URL(route.request().url());
      const match = /mock-([a-z0-9-]+)$/i.exec(url.pathname);
      const reference = (match?.[1] ?? '').toUpperCase();
      await route.fulfill({
        status: 302,
        headers: { location: `http://localhost:5173/fund/callback?reference=${reference}` },
        body: '',
      });
    });

    await page.goto('/fund');
    await expect(page.getByText('Test mode — no real money moves.')).toBeVisible();

    // Pick a ₦5,000 quick amount: fee preview and total update live.
    await page.getByRole('button', { name: '₦5,000', exact: true }).click();
    await expect(page.getByText('₦75.00', { exact: true })).toBeVisible();
    await expect(page.getByText('₦5,075.00', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /continue to paystack/i }).click();

    // Paystack "redirects" back; the callback verifies against the mock.
    await page.waitForURL(/\/fund\/callback\?reference=FND-\d+/, { timeout: 15_000 });
    const reference = new URL(page.url()).searchParams.get('reference');
    expect(reference).toMatch(/^FND-\d+$/);
    await expect(page.getByRole('heading', { name: /confirming your payment|payment confirmed/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Payment confirmed' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('₦5,000.00', { exact: true })).toBeVisible();

    // The receipt links to the funded transaction.
    await page.getByRole('button', { name: 'View transaction' }).click();
    await expect(page).toHaveURL(/\/transactions\/FND-\d+$/);
    await expect(page.getByText(reference, { exact: true }).first()).toBeVisible();

    // Close the detail drawer, then navigate in-app (no reload, so the
    // mock ledger survives): the balance grew by the funded amount.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.getByRole('link', { name: 'Home', exact: true }).first().click();
    await expect(page.getByTestId('balance-amount')).toHaveText('₦250,750.00');
  });
});
