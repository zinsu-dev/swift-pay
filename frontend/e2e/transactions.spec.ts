import { expect, test } from '@playwright/test';
import { loginAs } from './helpers';

test.describe('transactions', () => {
  test('filters apply, persist across reload, and can be cleared', async ({ page }) => {
    await loginAs(page);
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible();

    // Search for a known counterparty from the mock dataset.
    await page.getByLabel('Search', { exact: true }).fill('Chiamaka');
    await page.waitForURL(/search=Chiamaka/, { timeout: 10_000 });
    // Give the debounced fetch a beat, then assert narrowed results.
    await expect(page.getByText('Chiamaka Eze').first()).toBeVisible({ timeout: 10_000 });

    // Reload: the URL (and therefore the filter) survives.
    await page.reload();
    await expect(page.getByLabel('Search', { exact: true })).toHaveValue('Chiamaka');
    await expect(page).toHaveURL(/search=Chiamaka/);
    await expect(page.getByText('Chiamaka Eze').first()).toBeVisible({ timeout: 10_000 });

    // Clearing restores the full list.
    await page.getByRole('button', { name: /clear filters/i }).first().click();
    await expect(page).not.toHaveURL(/search=/);
  });

  test('opening a row shows the transaction detail drawer', async ({ page }) => {
    await loginAs(page);
    await page.goto('/transactions');
    await expect(page.getByText('Chiamaka Eze').first()).toBeVisible({ timeout: 10_000 });
    await page.getByText('Chiamaka Eze').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText(/SWP-/).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});
