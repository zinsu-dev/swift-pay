import { expect, test } from '@playwright/test';
import { DEMO_ADMIN, loginAs, resetMockCounters } from './helpers';

test.describe('admin access control', () => {
  test('non-admin users see a 403 page on /admin', async ({ page }) => {
    await loginAs(page);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Access denied (403)' })).toBeVisible();
    await expect(page.getByText(/don't have permission/i)).toBeVisible();
  });

  test('admin nav link is hidden for regular users', async ({ page }) => {
    await loginAs(page);
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0);
  });

  test('admin nav link is visible for admins', async ({ page }) => {
    await loginAs(page, DEMO_ADMIN);
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Admin' }).first()).toBeVisible();
  });
});

test.describe('admin user management', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, DEMO_ADMIN);
  });

  test('search, freeze with reason, and unfreeze update the UI', async ({ page }) => {
    await resetMockCounters(page);
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();

    // Find a regular active user (deterministic seed user in the mocks).
    await page.getByLabel('Search users').fill('Demo User');
    await expect(page).toHaveURL(/search=Demo/, { timeout: 10_000 });
    await expect(page.getByLabel('Search users')).toHaveValue('Demo User');
    const row = page.getByRole('row').filter({ hasText: 'Demo User' });
    await expect(row).toBeVisible();
    await row.click();

    // Detail page shows the user with an enabled Freeze button.
    await expect(page.getByRole('heading', { name: 'Demo User' })).toBeVisible();
    const freezeButton = page.getByRole('button', { name: 'Freeze account', exact: true });
    await expect(freezeButton).toBeEnabled();
    await freezeButton.click();

    // Reason is mandatory: the confirm button stays disabled for short input.
    const dialog = page.getByRole('dialog');
    const confirm = dialog.getByRole('button', { name: 'Freeze account', exact: true });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel(/reason for freezing/i).fill('short');
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel(/reason for freezing/i).fill('Suspected account takeover — E2E verification.');
    await expect(confirm).toBeEnabled();
    await confirm.click();

    // Frozen state shows who did it and when.
    await expect(page.getByText('Frozen', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Frozen by Adaeze Admin on/i)).toBeVisible();
    await expect(page.getByText(/Suspected account takeover/i)).toBeVisible();

    // Unfreeze restores the account.
    await page.getByRole('button', { name: 'Unfreeze account' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Unfreeze account' }).click();
    await expect(page.getByText('Active', { exact: true }).first()).toBeVisible();
  });

  test('admin cannot freeze themselves or other admins', async ({ page }) => {
    await page.goto('/admin/users');
    await page.getByLabel('Search users').fill('Adaeze Admin');
    await page.waitForURL(/search=Adaeze/, { timeout: 10_000 });
    const row = page.getByRole('row').filter({ hasText: 'Adaeze Admin' });
    await expect(row).toBeVisible();
    await row.click();

    const freezeButton = page.getByRole('button', { name: 'Freeze account', exact: true });
    await expect(freezeButton).toBeDisabled();
    await expect(page.getByText(/cannot freeze your own account|admin accounts cannot be frozen/i)).toBeVisible();
  });
});
