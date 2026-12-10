import { expect, test } from '@playwright/test';
import { DEMO_USER, loginAs } from './helpers';

test.describe('auth → dashboard', () => {
  test('registering a new account lands on the dashboard with a balance', async ({ page }) => {
    const stamp = Date.now().toString(36);
    await page.goto('/register');
    await page.getByLabel('Full name', { exact: true }).fill('E2E Tester');
    await page.getByLabel('Email', { exact: true }).fill(`e2e-${stamp}@example.com`);
    await page.getByLabel('Password', { exact: true }).fill('E2eTest123!');
    await page.getByLabel('Confirm password', { exact: true }).fill('E2eTest123!');
    await page.getByRole('button', { name: /create free account/i }).click();

    await page.waitForURL('**/dashboard');
    await expect(page.getByRole('heading', { name: /dashboard|good (morning|afternoon|evening)/i }).first()).toBeVisible();
    // Balance card renders the mock wallet balance.
    await expect(page.getByText('₦245,750.00')).toBeVisible();
  });

  test('logging in shows the dashboard with the wallet balance', async ({ page }) => {
    await loginAs(page, DEMO_USER);
    await expect(page.getByRole('heading', { name: /dashboard|good (morning|afternoon|evening)/i }).first()).toBeVisible();
    await expect(page.getByText('₦245,750.00')).toBeVisible();
  });
});
